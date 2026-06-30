import { WebSocket } from 'ws';
import {
  GAME_OVER,
  INIT_GAME,
  JOIN_GAME,
  MOVE,
  OPPONENT_DISCONNECTED,
  JOIN_ROOM,
  GAME_JOINED,
  GAME_NOT_FOUND,
  GAME_ALERT,
  GAME_ADDED,
  GAME_ENDED,
  EXIT_GAME,
} from './messages';
import { Game, isPromoting } from './Game';
import { connectDB, Game as GameModel, Move as MoveModel, User as UserModel } from './db';
import { socketManager, User } from './SocketManager';

export class GameManager {
  private games: Game[];
  private pendingGameId: string | null;
  private users: User[];

  constructor() {
    this.games = [];
    this.pendingGameId = null;
    this.users = [];
  }

  addUser(user: User) {
    this.users.push(user);
    this.addHandler(user);
  }

  removeUser(socket: WebSocket) {
    const user = this.users.find((user) => user.socket === socket);
    if (!user) {
      console.error('User not found?');
      return;
    }
    this.users = this.users.filter((user) => user.socket !== socket);
    socketManager.removeUser(user);
  }

  removeGame(gameId: string) {
    this.games = this.games.filter((g) => g.gameId !== gameId);
  }

  private addHandler(user: User) {
    user.socket.on('message', async (data) => {
      const message = JSON.parse(data.toString());

      if (message.type === INIT_GAME) {
        if (this.pendingGameId) {
          const game = this.games.find((x) => x.gameId === this.pendingGameId);
          if (!game) {
            console.error('Pending game not found?');
            return;
          }
          if (user.userId === game.player1UserId) {
            socketManager.broadcast(
              game.gameId,
              JSON.stringify({
                type: GAME_ALERT,
                payload: { message: 'Trying to Connect with yourself?' },
              }),
            );
            return;
          }
          socketManager.addUser(user, game.gameId);
          await game.updateSecondPlayer(user.userId);
          this.pendingGameId = null;
        } else {
          const game = new Game(user.userId, null);
          this.games.push(game);
          this.pendingGameId = game.gameId;
          socketManager.addUser(user, game.gameId);
          socketManager.broadcast(
            game.gameId,
            JSON.stringify({ type: GAME_ADDED, gameId: game.gameId }),
          );
        }
      }

      if (message.type === MOVE) {
        const gameId = message.payload.gameId;
        const game = this.games.find((game) => game.gameId === gameId);
        if (game) {
          game.makeMove(user, message.payload.move);
          if (game.result) {
            this.removeGame(game.gameId);
          }
        }
      }

      if (message.type === EXIT_GAME) {
        const gameId = message.payload.gameId;
        const game = this.games.find((game) => game.gameId === gameId);
        if (game) {
          game.exitGame(user);
          this.removeGame(game.gameId);
        }
      }

      if (message.type === JOIN_ROOM) {
        const gameId = message.payload?.gameId;
        if (!gameId) return;

        await connectDB();
        let availableGame = this.games.find((game) => game.gameId === gameId);

        // There is a game created but no second player yet
        if (availableGame && !availableGame.player2UserId) {
          socketManager.addUser(user, availableGame.gameId);
          await availableGame.updateSecondPlayer(user.userId);
          return;
        }

        const gameFromDb = await GameModel.findById(gameId);
        const movesFromDb = await MoveModel.find({ gameId }).sort({ moveNumber: 1 });

        // Fetch player info separately
        const whitePlayerDoc = gameFromDb
          ? await UserModel.findById(gameFromDb.whitePlayerId)
          : null;
        const blackPlayerDoc = gameFromDb
          ? await UserModel.findById(gameFromDb.blackPlayerId)
          : null;

        if (!gameFromDb) {
          user.socket.send(JSON.stringify({ type: GAME_NOT_FOUND }));
          return;
        }

        if (gameFromDb.status !== 'IN_PROGRESS') {
          user.socket.send(
            JSON.stringify({
              type: GAME_ENDED,
              payload: {
                result: gameFromDb.result,
                status: gameFromDb.status,
                moves: movesFromDb,
                blackPlayer: {
                  id: blackPlayerDoc?._id,
                  name: blackPlayerDoc?.name,
                },
                whitePlayer: {
                  id: whitePlayerDoc?._id,
                  name: whitePlayerDoc?.name,
                },
              },
            }),
          );
          return;
        }

        if (!availableGame) {
          const game = new Game(
            gameFromDb.whitePlayerId,
            gameFromDb.blackPlayerId,
            gameFromDb._id as string,
            gameFromDb.startAt,
          );
          game.seedMoves(
            movesFromDb.map((m) => ({
              id: m._id as string,
              gameId: m.gameId,
              moveNumber: m.moveNumber,
              from: m.from,
              to: m.to,
              comments: m.comments ?? null,
              timeTaken: m.timeTaken ?? null,
              createdAt: m.createdAt,
            })),
          );
          this.games.push(game);
          availableGame = game;
        }

        console.log(availableGame.getPlayer1TimeConsumed());
        console.log(availableGame.getPlayer2TimeConsumed());

        user.socket.send(
          JSON.stringify({
            type: GAME_JOINED,
            payload: {
              gameId,
              moves: movesFromDb,
              blackPlayer: { id: blackPlayerDoc?._id, name: blackPlayerDoc?.name },
              whitePlayer: { id: whitePlayerDoc?._id, name: whitePlayerDoc?.name },
              player1TimeConsumed: availableGame.getPlayer1TimeConsumed(),
              player2TimeConsumed: availableGame.getPlayer2TimeConsumed(),
            },
          }),
        );

        socketManager.addUser(user, gameId);
      }
    });
  }
}
