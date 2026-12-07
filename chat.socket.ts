import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { firebaseAuth } from '../config/firebase';
import { pool } from '../config/db';
import { isMember } from '../lib';

export let io: SocketIOServer;

export const userRoom = (userId: string) => `user:${userId}`;
export const conversationRoom = (conversationId: string) => `conversation:${conversationId}`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function initSocket(httpServer: HttpServer, corsOrigin: string | string[]) {
  io = new SocketIOServer(httpServer, { cors: { origin: corsOrigin } });

  io.use(async (socket: Socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) return next(new Error('Unauthorized'));
      const decoded = await firebaseAuth.verifyIdToken(token);
      if (!decoded.email_verified) return next(new Error('Unauthorized'));
      const { rows } = await pool.query('SELECT user_id FROM users WHERE firebase_uid = $1', [decoded.uid]);
      if (rows.length === 0) return next(new Error('Unauthorized'));
      socket.data.userId = rows[0].user_id as string;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId: string = socket.data.userId;
    socket.join(userRoom(userId));

    // Only members of a conversation may listen to it.
    socket.on('conversation:join', async (conversationId: unknown, ack?: (ok: boolean) => void) => {
      try {
        const ok = typeof conversationId === 'string' && UUID.test(conversationId)
          && (await isMember(conversationId, userId));
        if (ok) socket.join(conversationRoom(conversationId as string));
        if (typeof ack === 'function') ack(!!ok);
      } catch (err) {
        console.error('conversation:join failed', err);
        if (typeof ack === 'function') ack(false);
      }
    });
    socket.on('conversation:leave', (conversationId: unknown) => {
      if (typeof conversationId === 'string') socket.leave(conversationRoom(conversationId));
    });
  });

  return io;
}
