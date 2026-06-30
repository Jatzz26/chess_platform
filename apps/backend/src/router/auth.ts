import { Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { COOKIE_MAX_AGE } from '../consts';
import bcrypt from 'bcryptjs';
import { User, connectDB } from '../db';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key';

// Ensure DB is connected
connectDB().catch(console.error);

interface userJwtClaims {
  userId: string;
  name: string;
  isGuest?: boolean;
}

interface UserDetails {
  id: string;
  token?: string;
  name: string;
  isGuest?: boolean;
}

router.post('/guest', async (req: Request, res: Response) => {
  try {
    await connectDB();
    const bodyData = req.body;
    const guestUUID = 'guest-' + uuidv4();
    const id = uuidv4();

    const user = await User.create({
      _id: id,
      username: guestUUID,
      email: guestUUID + '@chess100x.com',
      name: bodyData.name || guestUUID,
      provider: 'GUEST',
    });

    const token = jwt.sign(
      { userId: user._id, name: user.name, isGuest: true },
      JWT_SECRET,
    );
    const userDetails: UserDetails = {
      id: user._id as string,
      name: user.name!,
      token,
      isGuest: true,
    };
    res.cookie('guest', token, { maxAge: COOKIE_MAX_AGE });
    res.json(userDetails);
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.post('/signup', async (req: Request, res: Response) => {
  try {
    await connectDB();
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: 'Missing fields' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();
    const user = await User.create({
      _id: id,
      username: email.split('@')[0] + '-' + uuidv4().substring(0, 4),
      email,
      name,
      password: hashedPassword,
      provider: 'EMAIL',
    });

    const token = jwt.sign(
      { userId: user._id, name: user.name, isGuest: false },
      JWT_SECRET,
    );
    const userDetails: UserDetails = {
      id: user._id as string,
      name: user.name!,
      token,
      isGuest: false,
    };
    res.cookie('token', token, { maxAge: COOKIE_MAX_AGE });
    res.json(userDetails);
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    await connectDB();
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Missing fields' });
    }

    const user = await User.findOne({ email });
    if (!user || user.provider !== 'EMAIL' || !user.password) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user._id, name: user.name, isGuest: false },
      JWT_SECRET,
    );
    const userDetails: UserDetails = {
      id: user._id as string,
      name: user.name!,
      token,
      isGuest: false,
    };
    res.cookie('token', token, { maxAge: COOKIE_MAX_AGE });
    res.json(userDetails);
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.get('/refresh', async (req: Request, res: Response) => {
  try {
    await connectDB();
    if (req.cookies && req.cookies.token) {
      const decoded = jwt.verify(req.cookies.token, JWT_SECRET) as userJwtClaims;
      const userDb = await User.findById(decoded.userId);
      if (!userDb) throw new Error('User not found');

      const token = jwt.sign({ userId: userDb._id, name: userDb.name, isGuest: false }, JWT_SECRET);
      res.cookie('token', token, { maxAge: COOKIE_MAX_AGE });
      res.json({ token, id: userDb._id, name: userDb.name, isGuest: false });
    } else if (req.cookies && req.cookies.guest) {
      const decoded = jwt.verify(req.cookies.guest, JWT_SECRET) as userJwtClaims;
      const token = jwt.sign(
        { userId: decoded.userId, name: decoded.name, isGuest: true },
        JWT_SECRET,
      );
      const User: UserDetails = {
        id: decoded.userId,
        name: decoded.name,
        token,
        isGuest: true,
      };
      res.cookie('guest', token, { maxAge: COOKIE_MAX_AGE });
      res.json(User);
    } else {
      res.status(401).json({ success: false, message: 'Unauthorized' });
    }
  } catch (e) {
    res.status(401).json({ success: false, message: 'Unauthorized' });
  }
});

router.get('/logout', (req: Request, res: Response) => {
  res.clearCookie('guest');
  res.clearCookie('token');
  res.clearCookie('jwt');
  res.json({ success: true, message: 'Logged out' });
});

export default router;
