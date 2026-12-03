import { Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';
import { isMember, zodMessage } from '../lib';
import { io, conversationRoom } from '../sockets/chat.socket';

const createSchema = z.object({
  conversationId: z.string().uuid(),
  serviceDescription: z.string().trim().min(1, 'Describe the service').max(2000),
  agreedPrice: z.number().nonnegative('Price cannot be negative').max(99999999),
  currency: z.string().trim().length(3, 'Currency must be 3 letters, like USD').transform((c) => c.toUpperCase()),
  durationMinutes: z.number().int('Duration must be whole minutes').positive('Duration must be more than 0').max(10080, 'Duration can be at most 7 days'),
});

export async function createAgreement(req: AuthRequest, res: Response) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const d = parsed.data;

  if (!(await isMember(d.conversationId, req.user!.user_id))) {
    return res.status(403).json({ error: 'Not a member' });
  }

  const { rows } = await pool.query(
    `INSERT INTO agreements
      (conversation_id, created_by, service_description, agreed_price, currency, duration_minutes, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'Proposed')
     RETURNING *`,
    [d.conversationId, req.user!.user_id, d.serviceDescription, d.agreedPrice, d.currency, d.durationMinutes]
  );
  io?.to(conversationRoom(d.conversationId)).emit('agreement:updated', rows[0]);
  res.status(201).json(rows[0]);
}

export async function getAgreement(req: AuthRequest, res: Response) {
  const { rows } = await pool.query(
    `SELECT a.*,
            (SELECT rating FROM reviews r
             WHERE r.agreement_id = a.agreement_id AND r.reviewer_id = $2) AS my_rating
     FROM agreements a
     JOIN conversation_members cm ON cm.conversation_id = a.conversation_id
     WHERE a.agreement_id = $1 AND cm.user_id = $2`,
    [req.params.id, req.user!.user_id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
}

const statusSchema = z.object({
  status: z.enum(['Confirmed', 'Completed', 'Cancelled']),
});

// Which status can follow which.
const NEXT: Record<string, string[]> = {
  Proposed: ['Confirmed', 'Cancelled'],
  Confirmed: ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

export async function updateAgreementStatus(req: AuthRequest, res: Response) {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const next = parsed.data.status;
  const me = req.user!.user_id;

  const found = await pool.query(
    `SELECT a.* FROM agreements a
     JOIN conversation_members cm ON cm.conversation_id = a.conversation_id
     WHERE a.agreement_id = $1 AND cm.user_id = $2`,
    [req.params.id, me]
  );
  if (found.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  const a = found.rows[0];

  if (!NEXT[a.status]?.includes(next)) {
    return res.status(400).json({ error: `A ${a.status.toLowerCase()} agreement cannot be marked ${next.toLowerCase()}` });
  }
  if (next === 'Confirmed' && a.created_by === me) {
    return res.status(403).json({ error: 'The other person has to confirm your proposal' });
  }

  // Only update if nobody changed it in the meantime.
  const { rows } = await pool.query(
    'UPDATE agreements SET status = $1 WHERE agreement_id = $2 AND status = $3 RETURNING *',
    [next, a.agreement_id, a.status]
  );
  if (rows.length === 0) return res.status(409).json({ error: 'This agreement was just changed. Refresh and try again.' });

  io?.to(conversationRoom(a.conversation_id)).emit('agreement:updated', rows[0]);
  res.json(rows[0]);
}
