import { pool } from './config/db';

export async function isMember(conversationId: string, userId: string) {
  const r = await pool.query(
    'SELECT 1 FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, userId]
  );
  return r.rows.length > 0;
}

/** Turns a zod error into one readable sentence. */
export function zodMessage(err: { issues: { path: (string | number)[]; message: string }[] }) {
  return err.issues.map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message)).join('; ');
}
