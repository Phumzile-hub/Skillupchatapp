import { Request } from 'express';

export interface DbUser {
  user_id: string;
  firebase_uid: string;
  email: string;
  full_name: string;
  created_at: Date;
  updated_at: Date;
}

export interface AuthRequest extends Request {
  user?: DbUser;
  /** When the user last typed their password (seconds since 1970). */
  authTime?: number;
}
