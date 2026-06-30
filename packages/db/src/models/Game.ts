import mongoose, { Document, Schema } from 'mongoose';

export type GameStatus = 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED' | 'TIME_UP' | 'PLAYER_EXIT';
export type GameResult = 'WHITE_WINS' | 'BLACK_WINS' | 'DRAW';
export type TimeControl = 'CLASSICAL' | 'RAPID' | 'BLITZ' | 'BULLET';

export interface IGame extends Document {
  _id: string;
  whitePlayerId: string;
  blackPlayerId: string;
  status: GameStatus;
  result?: GameResult;
  timeControl: TimeControl;
  startingFen: string;
  currentFen?: string;
  startAt: Date;
  endAt?: Date;
  opening?: string;
  event?: string;
}

const GameSchema = new Schema<IGame>({
  _id: { type: String, required: true },
  whitePlayerId: { type: String, required: true, ref: 'User' },
  blackPlayerId: { type: String, required: true, ref: 'User' },
  status: {
    type: String,
    enum: ['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'TIME_UP', 'PLAYER_EXIT'],
    required: true,
  },
  result: {
    type: String,
    enum: ['WHITE_WINS', 'BLACK_WINS', 'DRAW'],
  },
  timeControl: {
    type: String,
    enum: ['CLASSICAL', 'RAPID', 'BLITZ', 'BULLET'],
    required: true,
  },
  startingFen: {
    type: String,
    default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
  currentFen: { type: String },
  startAt: { type: Date, default: Date.now },
  endAt: { type: Date },
  opening: { type: String },
  event: { type: String },
});

export const Game = mongoose.models.Game || mongoose.model<IGame>('Game', GameSchema);
