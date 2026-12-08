import { Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';
import { isMember, zodMessage } from '../lib';
import { io, userRoom } from '../sockets/chat.socket';

export async function listConversations(req: AuthRequest, res: Response) {
  const me = req.user!.user_id;
  const { rows } = await pool.query(
    `SELECT c.conversation_id, c.updated_at,
            other.user_id AS other_user_id,
            other.full_name AS other_name,
            (SELECT message_text FROM messages m
             WHERE m.conversation_id = c.conversation_id
             ORDER BY created_at DESC LIMIT 1) AS last_message,
            (SELECT COUNT(*)::int FROM messages m
             WHERE m.conversation_id = c.conversation_id
               AND m.sender_id <> $1 AND m.read_at IS NULL) AS unread_count
     FROM conversations c
     JOIN conversation_members mine ON mine.conversation_id = c.conversation_id AND mine.user_id = $1
     LEFT JOIN conversation_members om ON om.conversation_id = c.conversation_id AND om.user_id <> $1
     LEFT JOIN users other ON other.user_id = om.user_id
     ORDER BY c.updated_at DESC`,
    [me]
  );
  res.json(rows);
}

/** Who the chat is with, the connection status, and the agreements made in it. */
export async function getConversation(req: AuthRequest, res: Response) {
  const { conversationId } = req.params;
  const me = req.user!.user_id;
  if (!(await isMember(conversationId, me))) return res.status(404).json({ error: 'Not found' });

  const other = await pool.query(
    `SELECT u.user_id, u.full_name FROM conversation_members cm
     JOIN users u ON u.user_id = cm.user_id
     WHERE cm.conversation_id = $1 AND cm.user_id <> $2 LIMIT 1`,
    [conversationId, me]
  );
  const otherUser = other.rows[0] ?? null;

  const connection = otherUser
    ? (await pool.query(
        `SELECT connection_id, requester_id, provider_id, status FROM connections
         WHERE (requester_id = $1 AND provider_id = $2) OR (requester_id = $2 AND provider_id = $1)
         LIMIT 1`,
        [me, otherUser.user_id]
      )).rows[0] ?? null
    : null;

  const agreements = await pool.query(
    `SELECT agreement_id, service_description, agreed_price, currency, duration_minutes, status, created_by, created_at
     FROM agreements WHERE conversation_id = $1 ORDER BY created_at DESC`,
    [conversationId]
  );

  res.json({ conversation_id: conversationId, other_user: otherUser, connection, agreements: agreements.rows });
}

export async function getMessages(req: AuthRequest, res: Response) {
  const { conversationId } = req.params;
  if (!(await isMember(conversationId, req.user!.user_id))) {
    return res.status(403).json({ error: 'Not a member' });
  }

  const { rows } = await pool.query(
    `SELECT m.message_id, m.conversation_id, m.sender_id, u.full_name AS sender_name,
            m.message_text, m.created_at, m.read_at
     FROM messages m JOIN users u ON u.user_id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC`,
    [conversationId]
  );
  res.json(rows);
}

const sendSchema = z.object({ messageText: z.string().trim().min(1).max(4000) });

export async function sendMessage(req: AuthRequest, res: Response) {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const { conversationId } = req.params;
  const senderId = req.user!.user_id;

  const members = await pool.query(
    'SELECT user_id FROM conversation_members WHERE conversation_id = $1',
    [conversationId]
  );
  const memberIds: string[] = members.rows.map((r) => r.user_id);
  if (!memberIds.includes(senderId)) return res.status(403).json({ error: 'Not a member' });

  const otherId = memberIds.find((id) => id !== senderId);
  if (otherId) {
    const declined = await pool.query(
      `SELECT 1 FROM connections WHERE status = 'Declined'
       AND ((requester_id = $1 AND provider_id = $2) OR (requester_id = $2 AND provider_id = $1))`,
      [senderId, otherId]
    );
    if (declined.rows.length > 0) {
      return res.status(403).json({ error: 'This connection request was declined' });
    }
  }

  const { rows } = await pool.query(
    `INSERT INTO messages (conversation_id, sender_id, message_text)
     VALUES ($1, $2, $3) RETURNING *`,
    [conversationId, senderId, parsed.data.messageText]
  );
  await pool.query('UPDATE conversations SET updated_at = NOW() WHERE conversation_id = $1', [conversationId]);

  const message = { ...rows[0], sender_name: req.user!.full_name };
  // Sent to each member's own room, so it arrives even if their chat screen
  // hasn't finished joining the conversation room yet.
  const rooms = memberIds.map(userRoom);
  io?.to(rooms).emit('message:new', message);
  io?.to(rooms).emit('conversation:updated', { conversationId });

  res.status(201).json(message);
}

/** Marks the other person's messages in this chat as read. */
export async function markRead(req: AuthRequest, res: Response) {
  const { conversationId } = req.params;
  const me = req.user!.user_id;
  if (!(await isMember(conversationId, me))) return res.status(403).json({ error: 'Not a member' });

  const { rowCount } = await pool.query(
    `UPDATE messages SET read_at = NOW()
     WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL`,
    [conversationId, me]
  );
  if (rowCount) {
    const members = await pool.query('SELECT user_id FROM conversation_members WHERE conversation_id = $1', [conversationId]);
    io?.to(members.rows.map((r) => userRoom(r.user_id))).emit('messages:read', { conversationId, readerId: me });
  }
  res.status(204).send();
}
