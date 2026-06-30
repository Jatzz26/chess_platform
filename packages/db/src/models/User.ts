import mongoose, { Document, Schema } from 'mongoose';

export type AuthProvider = 'EMAIL' | 'GOOGLE' | 'GITHUB' | 'GUEST';

export interface IUser extends Document {
  _id: string;
  username?: string;
  name?: string;
  email: string;
  provider: AuthProvider;
  password?: string;
  rating: number;
  createdAt: Date;
  lastLogin?: Date;
}

const UserSchema = new Schema<IUser>({
  _id: { type: String, required: true },
  username: { type: String, unique: true, sparse: true },
  name: { type: String },
  email: { type: String, required: true, unique: true },
  provider: {
    type: String,
    enum: ['EMAIL', 'GOOGLE', 'GITHUB', 'GUEST'],
    required: true,
  },
  password: { type: String },
  rating: { type: Number, default: 1200 },
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date },
});

export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
