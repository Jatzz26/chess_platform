import { Chess, Move, Square } from 'chess.js';
import {
  GAME_ENDED,
  INIT_GAME,
  MOVE,
} from './messages';
import { connectDB, User, Game as GameModel, Move as MoveModel } from './db';

import { randomUUID } from 'crypto';
import { socketManager, User as SocketUser } from './SocketManager';

type GAME_STATUS = 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED' | 'TIME_UP' | 'PLAYER_EXIT';
type GAME_RESULT = 'WHITE_WINS' | 'BLACK_WINS' | 'DRAW';

const GAME_TIME_MS = 10 * 60 * 60 * 1000;

export function isPromoting(chess: Chess, from: Square, to: Square) {
  if (!from) return false;

  const piece = chess.get(from);
  if (piece?.type !== 'p') return false;
  if (piece.color !== chess.turn()) return false;
  if (!['1', '8'].some((it) => to.endsWith(it))) return false;

  return chess
    .moves({ square: from, verbose: true })
    .map((it) => it.to)
    .includes(to);
}

export class Game {
  public gameId: string;
  public player1UserId: string;
  public player2UserId: string | null;
  public board: Chess;
  private moveCount = 0;
  private timer: NodeJS.Timeout | null = null;
  private moveTimer: NodeJS.Timeout | null = null;
  public result: GAME_RESULT | null = null;
  private player1TimeConsumed = 0;
  private player2TimeConsumed = 0;
  private startTime = new Date(Date.now());
  private lastMoveTime = new Date(Date.now());

  constructor(player1UserId: string, player2UserId: string | null, gameId?: string, startTime?: Date) {
    this.player1UserId = player1UserId;
    this.player2UserId = player2UserId;
    this.board = new Chess();
    this.gameId = gameId ?? randomUUID();
    if (startTime) {
      this.startTime = startTime;
      this.lastMoveTime = startTime;
    }
  }

  seedMoves(moves: {
    id: string;
    gameId: string;
    moveNumber: number;
    from: string;
    to: string;
    comments: string | null;
    timeTaken: number | null;
    createdAt: Date;
  }[]) {
    console.log(moves);
    moves.forEach((move) => {
      if (isPromoting(this.board, move.from as Square, move.to as Square)) {
        this.board.move({ from: move.from, to: move.to, promotion: 'q' });
      } else {
        this.board.move({ from: move.from, to: move.to });
      }
    });
    this.moveCount = moves.length;
    if (moves[moves.length - 1]) {
      this.lastMoveTime = moves[moves.length - 1].createdAt;
    }

    moves.forEach((move, index) => {
      if (move.timeTaken) {
        if (index % 2 === 0) {
          this.player1TimeConsumed += move.timeTaken;
        } else {
          this.player2TimeConsumed += move.timeTaken;
        }
      }
    });
    this.resetAbandonTimer();
    this.resetMoveTimer();
  }

  async updateSecondPlayer(player2UserId: string) {
    this.player2UserId = player2UserId;
    await connectDB();

    const users = await User.find({
      _id: { $in: [this.player1UserId, this.player2UserId] },
    });

    try {
      await this.createGameInDb();
    } catch (e) {
      console.error(e);
      return;
    }

    const WhitePlayer = users.find((u) => u._id === this.player1UserId);
    const BlackPlayer = users.find((u) => u._id === this.player2UserId);

    socketManager.broadcast(
      this.gameId,
      JSON.stringify({
        type: INIT_GAME,
        payload: {
          gameId: this.gameId,
          whitePlayer: {
            name: WhitePlayer?.name,
            id: this.player1UserId,
            isGuest: WhitePlayer?.provider === 'GUEST',
          },
          blackPlayer: {
            name: BlackPlayer?.name,
            id: this.player2UserId,
            isGuest: BlackPlayer?.provider === 'GUEST',
          },
          fen: this.board.fen(),
          moves: [],
        },
      }),
    );
  }

  async createGameInDb() {
    this.startTime = new Date(Date.now());
    this.lastMoveTime = this.startTime;
    await connectDB();

    await GameModel.findByIdAndUpdate(
      this.gameId,
      {
        $setOnInsert: {
          _id: this.gameId,
          timeControl: 'CLASSICAL',
          status: 'IN_PROGRESS',
          startAt: this.startTime,
          currentFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          whitePlayerId: this.player1UserId,
          blackPlayerId: this.player2UserId ?? '',
        },
      },
      { upsert: true, new: true }
    );

  }

  async addMoveToDb(move: Move, moveTimestamp: Date) {
    await connectDB();
    await MoveModel.create({
      _id: randomUUID(),
      gameId: this.gameId,
      moveNumber: this.moveCount + 1,
      from: move.from,
      to: move.to,
      before: move.before,
      after: move.after,
      createdAt: moveTimestamp,
      timeTaken: moveTimestamp.getTime() - this.lastMoveTime.getTime(),
      san: move.san,
    });
    await GameModel.findByIdAndUpdate(this.gameId, { currentFen: move.after });
  }

  async makeMove(user: SocketUser, move: Move) {
    if (this.board.turn() === 'w' && user.userId !== this.player1UserId) return;
    if (this.board.turn() === 'b' && user.userId !== this.player2UserId) return;

    if (this.result) {
      console.error(`User ${user.userId} is making a move post game completion`);
      return;
    }

    const moveTimestamp = new Date(Date.now());

    try {
      if (isPromoting(this.board, move.from, move.to)) {
        this.board.move({ from: move.from, to: move.to, promotion: 'q' });
      } else {
        this.board.move({ from: move.from, to: move.to });
      }
    } catch (e) {
      console.error('Error while making move');
      return;
    }

    if (this.board.turn() === 'b') {
      this.player1TimeConsumed += moveTimestamp.getTime() - this.lastMoveTime.getTime();
    }
    if (this.board.turn() === 'w') {
      this.player2TimeConsumed += moveTimestamp.getTime() - this.lastMoveTime.getTime();
    }


    this.lastMoveTime = moveTimestamp;

    // Broadcast FIRST so clients update immediately regardless of DB state
    socketManager.broadcast(
      this.gameId,
      JSON.stringify({
        type: MOVE,
        payload: {
          move,
          player1TimeConsumed: this.player1TimeConsumed,
          player2TimeConsumed: this.player2TimeConsumed,
        },
      }),
    );

    // Persist to DB in background — don't let a DB error freeze the game
    this.addMoveToDb(move, moveTimestamp).catch((e) =>
      console.error('Failed to save move to DB:', e)
    );
    this.resetAbandonTimer();
    this.resetMoveTimer();

    if (this.board.isGameOver()) {
      const result = this.board.isDraw()
        ? 'DRAW'
        : this.board.turn() === 'b'
          ? 'WHITE_WINS'
          : 'BLACK_WINS';

      this.endGame('COMPLETED', result);
    }

    this.moveCount++;
  }

  getPlayer1TimeConsumed() {
    if (this.board.turn() === 'w') {
      return this.player1TimeConsumed + (Date.now() - this.lastMoveTime.getTime());
    }
    return this.player1TimeConsumed;
  }

  getPlayer2TimeConsumed() {
    if (this.board.turn() === 'b') {
      return this.player2TimeConsumed + (Date.now() - this.lastMoveTime.getTime());
    }
    return this.player2TimeConsumed;
  }

  async resetAbandonTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.endGame('ABANDONED', this.board.turn() === 'b' ? 'WHITE_WINS' : 'BLACK_WINS');
    }, 60 * 1000);
  }

  async resetMoveTimer() {
    if (this.moveTimer) clearTimeout(this.moveTimer);
    const turn = this.board.turn();
    const timeLeft = GAME_TIME_MS - (turn === 'w' ? this.player1TimeConsumed : this.player2TimeConsumed);
    this.moveTimer = setTimeout(() => {
      this.endGame('TIME_UP', turn === 'b' ? 'WHITE_WINS' : 'BLACK_WINS');
    }, timeLeft);
  }

  async exitGame(user: SocketUser) {
    this.endGame('PLAYER_EXIT', user.userId === this.player2UserId ? 'WHITE_WINS' : 'BLACK_WINS');
  }

  async endGame(status: GAME_STATUS, result: GAME_RESULT) {
    await connectDB();
    await GameModel.findByIdAndUpdate(this.gameId, { status, result });

    const updatedGame = await GameModel.findById(this.gameId)
      .populate<{ whitePlayerId: { _id: string; name: string } }>('whitePlayerId')
      .populate<{ blackPlayerId: { _id: string; name: string } }>('blackPlayerId');

    const moves = await MoveModel.find({ gameId: this.gameId }).sort({ moveNumber: 1 });

    if (!updatedGame) return;

    const whitePlayer = updatedGame.whitePlayerId as unknown as { _id: string; name: string };
    const blackPlayer = updatedGame.blackPlayerId as unknown as { _id: string; name: string };

    socketManager.broadcast(
      this.gameId,
      JSON.stringify({
        type: GAME_ENDED,
        payload: {
          result,
          status,
          moves,
          blackPlayer: { id: blackPlayer?._id, name: blackPlayer?.name },
          whitePlayer: { id: whitePlayer?._id, name: whitePlayer?.name },
        },
      }),
    );

    this.clearTimer();
    this.clearMoveTimer();
  }

  clearMoveTimer() {
    if (this.moveTimer) clearTimeout(this.moveTimer);
  }

  setTimer(timer: NodeJS.Timeout) {
    this.timer = timer;
  }

  clearTimer() {
    if (this.timer) clearTimeout(this.timer);
  }
}
