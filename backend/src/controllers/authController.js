import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AUTH_COOKIE_NAME, signAuthToken } from '../middleware/auth.js';

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    role: user.role,
    badgeNumber: user.badgeNumber || '',
    active: user.active,
  };
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
  };
}

function sendAuthSession(res, user, statusCode = 200) {
  const token = signAuthToken(user);

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: 12 * 60 * 60 * 1000,
  });

  return res.status(statusCode).json({
    user: sanitizeUser(user),
    token,
  });
}

export async function register(req, res, next) {
  try {
    const name = req.body.name.trim();
    const username = req.body.username.trim().toLowerCase();
    const password = req.body.password;
    const badgeNumber = typeof req.body.badgeNumber === 'string' ? req.body.badgeNumber.trim() : '';

    const existing = await User.exists({ username });
    if (existing) {
      return res.status(409).json({ message: 'Username is already taken.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      username,
      passwordHash,
      // Self-registration always assigns guard role; admins are provisioned separately.
      role: 'guard',
      badgeNumber,
    });

    return sendAuthSession(res, user, 201);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const username = req.body.username.trim().toLowerCase();
    const password = req.body.password;

    const user = await User.findOne({ username }).select('+passwordHash');
    if (!user || !user.active) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const passwordMatches = await user.comparePassword(password);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    return sendAuthSession(res, user, 200);
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

export async function logout(req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  res.json({ message: 'Logged out.' });
}

export async function listUsers(req, res, next) {
  try {
    const users = await User.find().sort({ role: 1, name: 1 }).lean();
    res.json({ users: users.map(sanitizeUser) });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, username, password, role = 'guard', badgeNumber = '' } = req.body || {};

    if (!name?.trim() || !username?.trim() || !password || password.length < 6) {
      return res.status(400).json({
        message: 'Name, username, and a password of at least 6 characters are required.',
      });
    }

    if (!['guard', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be guard or admin.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      passwordHash,
      role,
      badgeNumber: badgeNumber.trim(),
    });

    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}
