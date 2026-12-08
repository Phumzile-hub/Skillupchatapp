import { Request, Response, NextFunction, RequestHandler } from 'express';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Express 4 does not catch errors thrown by async handlers. Without this wrapper
// a single failed query becomes an unhandled rejection that stops the server.
export const asyncHandler =
  (fn: (req: any, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return;

  if (err instanceof HttpError || (err?.status && err?.message && err.status < 500)) {
    return res.status(err.status).json({ error: err.message });
  }
  // Postgres errors
  if (err?.code === '22P02') return res.status(400).json({ error: 'Invalid id' });
  if (err?.code === '23505') {
    if (String(err.constraint).includes('email')) {
      return res.status(409).json({ error: 'This email is already registered. Log in instead.' });
    }
    return res.status(409).json({ error: 'That already exists.' });
  }
  // Firebase token errors
  if (typeof err?.code === 'string' && err.code.startsWith('auth/')) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}
