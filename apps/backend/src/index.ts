import buffer from 'buffer';
if (!buffer.SlowBuffer) {
  (buffer as any).SlowBuffer = buffer.Buffer;
}

import express from 'express';
import v1Router from './router/v1';
import cors from 'cors';

import authRoute from './router/auth';
import dotenv from 'dotenv';
import { connectDB } from './db';
import session from 'express-session';

import cookieParser from 'cookie-parser';
import { COOKIE_MAX_AGE } from './consts';

const app = express();

dotenv.config();
connectDB().catch(console.error);
app.use(express.json());
app.use(cookieParser());
app.use(
  session({
    secret: process.env.COOKIE_SECRET || 'keyboard cat',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: COOKIE_MAX_AGE },
  }),
);



const allowedHosts = process.env.ALLOWED_HOSTS
  ? process.env.ALLOWED_HOSTS.split(',')
  : [];

app.use(
  cors({
    origin: allowedHosts,
    methods: 'GET,POST,PUT,DELETE',
    credentials: true,
  }),
);

app.use('/auth', authRoute);
app.use('/v1', v1Router);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
