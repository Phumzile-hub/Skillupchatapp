import { Response, NextFunction } from 'express';
import { firebaseAuth } from '../config/firebase';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing bearer token' });
  }
  let decoded;
  try {
    decoded = await firebaseAuth.verifyIdToken(header.slice('Bearer '.length));
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Only verified email addresses can use the app.
  if (!decoded.email_verified) {
    return res.status(403).json({ error: 'Please verify your email address first.', code: 'EMAIL_NOT_VERIFIED' });
  }

  const { rows } = await pool.query('SELECT * FROM users WHERE firebase_uid = $1', [decoded.uid]);
  if (rows.length === 0) {
    return res.status(401).json({ error: 'User not registered', code: 'NOT_REGISTERED' });
  }
  req.user = rows[0];
  req.authTime = decoded.auth_time;
  next();
}
