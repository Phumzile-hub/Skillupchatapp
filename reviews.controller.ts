import { Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';
import { zodMessage } from '../lib';

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export async function createReview(req: AuthRequest, res: Response) {
  const { agreementId } = req.params;
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });

  const agreement = await pool.query(
    `SELECT a.*, ARRAY_AGG(cm.user_id) AS member_ids
     FROM agreements a
     JOIN conversation_members cm ON cm.conversation_id = a.conversation_id
     WHERE a.agreement_id = $1
     GROUP BY a.agreement_id`,
    [agreementId]
  );
  if (agreement.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  const a = agreement.rows[0];
  const memberIds: string[] = a.member_ids;

  if (!memberIds.includes(req.user!.user_id)) return res.status(403).json({ error: 'Not a member' });
  if (a.status !== 'Completed') return res.status(400).json({ error: 'Agreement must be Completed before review' });

  const revieweeId = memberIds.find((id) => id !== req.user!.user_id);
  if (!revieweeId) return res.status(400).json({ error: 'No counterparty found' });

  const existing = await pool.query(
    'SELECT 1 FROM reviews WHERE agreement_id = $1 AND reviewer_id = $2',
    [agreementId, req.user!.user_id]
  );
  if (existing.rows.length > 0) return res.status(409).json({ error: 'You already reviewed this agreement' });

  const { rows } = await pool.query(
    `INSERT INTO reviews (agreement_id, reviewer_id, reviewee_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [agreementId, req.user!.user_id, revieweeId, parsed.data.rating, parsed.data.comment ?? null]
  );
  res.status(201).json(rows[0]);
}