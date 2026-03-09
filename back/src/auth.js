import jwt from 'jsonwebtoken';
import config from './config.js';

export function signToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, config.jwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing bearer token' });
  }

  try {
    req.user = verifyToken(authHeader.slice(7));
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}
