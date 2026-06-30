import mongoose, { Document, Schema } from 'mongoose';

export interface IMove extends Document {
  _id: string;
  gameId: string;
  moveNumber: number;
  from: string;
  to: string;
  comments?: string;
  before: string;
  after: string;
  timeTaken?: number;
  createdAt: Date;
  san?: string;
}

const MoveSchema = new Schema<IMove>({
  _id: { type: String, required: true },
  gameId: { type: String, required: true, ref: 'Game' },
  moveNumber: { type: Number, required: true },
  from: { type: String, required: true },
  to: { type: String, required: true },
  comments: { type: String },
  before: { type: String, required: true },
  after: { type: String, required: true },
  timeTaken: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  san: { type: String },
});

MoveSchema.index({ gameId: 1 });

export const Move = mongoose.models.Move || mongoose.model<IMove>('Move', MoveSchema);
