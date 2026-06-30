import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGO_URL = process.env.MONGO_URL || '';

let isConnected = false;

export async function connectDB() {
  if (isConnected) return;
  if (!MONGO_URL) throw new Error('MONGO_URL environment variable is not set');
  await mongoose.connect(MONGO_URL);
  isConnected = true;
  console.log('Connected to MongoDB');
}

export { User } from './models/User';
export type { IUser, AuthProvider } from './models/User';

export { Game } from './models/Game';
export type { IGame, GameStatus, GameResult, TimeControl } from './models/Game';

export { Move } from './models/Move';
export type { IMove } from './models/Move';
