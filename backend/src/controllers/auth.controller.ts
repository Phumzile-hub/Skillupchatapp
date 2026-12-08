import { Request, Response } from 'express';
import { z } from 'zod';
import { firebaseAuth } from '../config/firebase';
import { pool } from '../config/db';
import { zodMessage } from '../lib';
import { brevoConfigured, sendEmail, verificationEmail } from '../email';

const registerSchema = z.object({
  idToken: z.string().min(10),
  fullName: z.string().trim().min(1, 'Enter your name').max(120),
});

export async function register(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const { idToken, fullName } = parsed.data;

  let decoded;
  try {
    decoded = await firebaseAuth.verifyIdToken(idToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  const email = decoded.email;
  if (!email) return res.status(400).json({ error: 'Firebase account has no email' });

  const { rows } = await pool.query(
    `INSERT INTO users (firebase_uid, email, full_name)
     VALUES ($1, $2, $3)
     ON CONFLICT (firebase_uid) DO UPDATE
       SET full_name = EXCLUDED.full_name, updated_at = NOW()
     RETURNING *`,
    [decoded.uid, email, fullName]
  );

  const user = rows[0];
  await pool.query(
    `INSERT INTO profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [user.user_id]
  );

  return res.status(201).json(user);
}
const discardSchema = z.object({ idToken: z.string().min(10) });

/**
 * Removes an account whose email was never verified (e.g. a typo in the
 * address), so the person can sign up again with the right one.
 * Verified accounts must use "Delete account" instead.
 */
export async function discardUnverified(req: Request, res: Response) {
  const parsed = discardSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });

  let decoded;
  try {
    decoded = await firebaseAuth.verifyIdToken(parsed.data.idToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  if (decoded.email_verified) {
    return res.status(400).json({ error: 'This account is verified. Use Delete account in your profile instead.' });
  }

  await pool.query('DELETE FROM users WHERE firebase_uid = $1', [decoded.uid]);
  await firebaseAuth.deleteUser(decoded.uid);
  res.status(204).send();
}

const sendVerificationSchema = z.object({ idToken: z.string().min(10) });

/** True for "couldn't reach Google" errors, as opposed to a bad token. */
function isNetworkError(e: any): boolean {
  const code = String(e?.code ?? '');
  return code.includes('network') || code === 'app/invalid-credential' || /ETIMEDOUT|ENOTFOUND|ECONNRESET|EAI_AGAIN|making request/i.test(String(e?.message ?? ''));
}
const lastSent = new Map<string, number>(); // uid -> time, to stop email spamming

/** Sends the "verify your email" message through Brevo. */
export async function sendVerification(req: Request, res: Response) {
  const parsed = sendVerificationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });

  if (!brevoConfigured()) {
    return res.status(503).json({ error: 'Email sending is not set up on the server.', code: 'EMAIL_NOT_CONFIGURED' });
  }

  let decoded;
  try {
    decoded = await firebaseAuth.verifyIdToken(parsed.data.idToken);
  } catch (e: any) {
    // A network problem reaching Google is not the user's fault: say so, so the app can fall back.
    if (isNetworkError(e)) {
      console.error('Could not reach Firebase to check the token', e);
      return res.status(502).json({ error: 'Could not send the email right now. Try again in a minute.', code: 'EMAIL_SEND_FAILED' });
    }
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  if (!decoded.email) return res.status(400).json({ error: 'This account has no email address.' });
  if (decoded.email_verified) return res.status(400).json({ error: 'Your email is already verified.', code: 'ALREADY_VERIFIED' });

  const now = Date.now();
  const last = lastSent.get(decoded.uid) ?? 0;
  if (now - last < 55_000) {
    return res.status(429).json({ error: `Please wait ${Math.ceil((55_000 - (now - last)) / 1000)} seconds before asking for another email.` });
  }
  lastSent.set(decoded.uid, now);

  try {
    const link = await firebaseAuth.generateEmailVerificationLink(decoded.email);
    const { rows } = await pool.query('SELECT full_name FROM users WHERE firebase_uid = $1', [decoded.uid]);
    const name = rows[0]?.full_name || (decoded.name as string | undefined) || decoded.email.split('@')[0];
    await sendEmail({ to: decoded.email, toName: name, ...verificationEmail(name, link) });
  } catch (e) {
    // Any failure here (Firebase link, database, Brevo) answers 502 so the app falls back to Firebase's email.
    lastSent.delete(decoded.uid);
    console.error('Brevo send failed', e);
    return res.status(502).json({ error: 'Could not send the email right now. Try again in a minute.', code: 'EMAIL_SEND_FAILED' });
  }
  res.status(204).send();
}
