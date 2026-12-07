import { Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';
import { zodMessage } from '../lib';
import { io, userRoom } from '../sockets/chat.socket';

const createSchema = z.object({ providerId: z.string().uuid() });

/**
 * Starts a connection and its chat. If the two users are already connected (in
 * either direction) the existing chat is returned instead of an error.
 */
export async function createConnection(req: AuthRequest, res: Response) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const requesterId = req.user!.user_id;
  const { providerId } = parsed.data;

  if (requesterId === providerId) {
    return res.status(400).json({ error: 'You cannot connect to yourself' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialise requests for the same pair so two taps never create two chats.
    const [a, b] = [requesterId, providerId].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${a}:${b}`]);

    const provider = await client.query('SELECT user_id FROM users WHERE user_id = $1', [providerId]);
    if (provider.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }

    const existing = await client.query(
      `SELECT * FROM connections
       WHERE (requester_id = $1 AND provider_id = $2) OR (requester_id = $2 AND provider_id = $1)`,
      [requesterId, providerId]
    );
    const convo = await client.query(
      `SELECT cm1.conversation_id FROM conversation_members cm1
       JOIN conversation_members cm2 ON cm2.conversation_id = cm1.conversation_id
       WHERE cm1.user_id = $1 AND cm2.user_id = $2 LIMIT 1`,
      [requesterId, providerId]
    );

    if (existing.rows.length > 0 && convo.rows.length > 0) {
      await client.query('COMMIT');
      return res.status(200).json({ ...existing.rows[0], conversationId: convo.rows[0].conversation_id });
    }

    const connection = existing.rows[0] ?? (await client.query(
      `INSERT INTO connections (requester_id, provider_id, status)
       VALUES ($1, $2, 'Pending') RETURNING *`,
      [requesterId, providerId]
    )).rows[0];

    let conversationId: string = convo.rows[0]?.conversation_id;
    if (!conversationId) {
      conversationId = (await client.query(
        'INSERT INTO conversations DEFAULT VALUES RETURNING conversation_id'
      )).rows[0].conversation_id;
      await client.query(
        'INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
        [conversationId, requesterId, providerId]
      );
    }
    await client.query('COMMIT');

    io?.to(userRoom(providerId)).emit('conversation:updated', { conversationId });
    res.status(201).json({ ...connection, conversationId });
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export async function listConnections(req: AuthRequest, res: Response) {
  const { rows } = await pool.query(
    `SELECT c.*, ur.full_name AS requester_name, up.full_name AS provider_name
     FROM connections c
     JOIN users ur ON ur.user_id = c.requester_id
     JOIN users up ON up.user_id = c.provider_id
     WHERE c.requester_id = $1 OR c.provider_id = $1
     ORDER BY c.created_at DESC`,
    [req.user!.user_id]
  );
  res.json(rows);
}

const respondSchema = z.object({ status: z.enum(['Accepted', 'Declined']) });

/** The person who received the request accepts or declines it. */
export async function respondToConnection(req: AuthRequest, res: Response) {
  const parsed = respondSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });

  const { rows } = await pool.query(
    `UPDATE connections SET status = $1
     WHERE connection_id = $2 AND provider_id = $3 AND status = 'Pending'
     RETURNING *`,
    [parsed.data.status, req.params.id, req.user!.user_id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: 'No pending request to answer' });
  }
  io?.to(userRoom(rows[0].requester_id)).emit('connection:updated', rows[0]);
  res.json(rows[0]);
}
