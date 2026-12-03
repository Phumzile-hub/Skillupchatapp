import { Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';
import { zodMessage } from '../lib';
import { firebaseAuth } from '../config/firebase';

export async function getMe(req: AuthRequest, res: Response) {
  const { rows } = await pool.query(
    `SELECT u.*, p.bio, p.location, p.profile_picture_url
     FROM users u LEFT JOIN profiles p ON p.user_id = u.user_id
     WHERE u.user_id = $1`,
    [req.user!.user_id]
  );
  res.json(rows[0]);
}

const updateMeSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter your name').max(120).optional(),
  bio: z.string().trim().max(1000, 'Bio can be at most 1000 characters').optional(),
  location: z.string().trim().max(120).optional(),
  profilePictureUrl: z.string().url().max(500).startsWith('https://', 'Picture link must start with https://').optional(),
});

export async function updateMe(req: AuthRequest, res: Response) {
  const parsed = updateMeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const { fullName, bio, location, profilePictureUrl } = parsed.data;

  await pool.query(
    `UPDATE users SET full_name = COALESCE($1, full_name), updated_at = NOW()
     WHERE user_id = $2`,
    [fullName ?? null, req.user!.user_id]
  );

  await pool.query(
    `INSERT INTO profiles (user_id, bio, location, profile_picture_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET
       bio = COALESCE(EXCLUDED.bio, profiles.bio),
       location = COALESCE(EXCLUDED.location, profiles.location),
       profile_picture_url = COALESCE(EXCLUDED.profile_picture_url, profiles.profile_picture_url)`,
    [req.user!.user_id, bio ?? null, location ?? null, profilePictureUrl ?? null]
  );

  res.status(204).send();
}

export async function getPublicProfile(req: AuthRequest, res: Response) {
  const { userId } = req.params;

  const { rows } = await pool.query(
    `SELECT u.user_id, u.full_name, p.bio, p.location, p.profile_picture_url
     FROM users u LEFT JOIN profiles p ON p.user_id = u.user_id
     WHERE u.user_id = $1`,
    [userId]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });

  const skills = await pool.query(
    `SELECT us.user_skill_id, s.skill_name, c.category_name,
            us.experience_years, us.proficiency, us.description
     FROM user_skills us
     JOIN skills s ON s.skill_id = us.skill_id
     JOIN skill_categories c ON c.category_id = s.category_id
     WHERE us.user_id = $1`,
    [userId]
  );

  const rating = await pool.query(
    `SELECT AVG(rating)::float AS avg, COUNT(*)::int AS count
     FROM reviews WHERE reviewee_id = $1`,
    [userId]
  );

  // Services this person has delivered, and what people said about them.
  const completed = await pool.query(
    `SELECT COUNT(DISTINCT a.agreement_id)::int AS count
     FROM agreements a
     JOIN conversation_members cm ON cm.conversation_id = a.conversation_id AND cm.user_id = $1
     WHERE a.status = 'Completed'`,
    [userId]
  );
  const reviews = await pool.query(
    `SELECT r.review_id, r.rating, r.comment, r.created_at,
            u.full_name AS reviewer_name, a.service_description
     FROM reviews r
     JOIN users u ON u.user_id = r.reviewer_id
     JOIN agreements a ON a.agreement_id = r.agreement_id
     WHERE r.reviewee_id = $1
     ORDER BY r.created_at DESC
     LIMIT 10`,
    [userId]
  );

  res.json({
    ...rows[0],
    skills: skills.rows,
    completedServices: completed.rows[0].count,
    reviews: reviews.rows,
    averageRating: rating.rows[0].avg ?? 0,
    reviewCount: rating.rows[0].count,
  });
}

export async function searchProviders(req: AuthRequest, res: Response) {
  const { skill, category, location } = req.query as Record<string, string | undefined>;
  const params: any[] = [req.user!.user_id];
  // Only people who offer at least one skill are providers.
  const conditions: string[] = ['u.user_id <> $1', 'EXISTS (SELECT 1 FROM user_skills x WHERE x.user_id = u.user_id)'];

  if (skill) {
    params.push(`%${skill.toLowerCase()}%`);
    conditions.push(`EXISTS (
      SELECT 1 FROM user_skills us JOIN skills s ON s.skill_id = us.skill_id
      WHERE us.user_id = u.user_id AND LOWER(s.skill_name) LIKE $${params.length}
    )`);
  }
  if (category) {
    params.push(category.toLowerCase());
    conditions.push(`EXISTS (
      SELECT 1 FROM user_skills us
      JOIN skills s ON s.skill_id = us.skill_id
      JOIN skill_categories c ON c.category_id = s.category_id
      WHERE us.user_id = u.user_id AND LOWER(c.category_name) = $${params.length}
    )`);
  }
  if (location) {
    params.push(`%${location.toLowerCase()}%`);
    conditions.push(`LOWER(p.location) LIKE $${params.length}`);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const { rows } = await pool.query(
    `SELECT u.user_id, u.full_name, p.bio, p.location, p.profile_picture_url,
            COALESCE(AVG(r.rating), 0)::float AS average_rating,
            COUNT(DISTINCT r.review_id)::int AS review_count,
            COUNT(DISTINCT us.user_skill_id)::int AS skill_count
     FROM users u
     LEFT JOIN profiles p ON p.user_id = u.user_id
     LEFT JOIN reviews r ON r.reviewee_id = u.user_id
     LEFT JOIN user_skills us ON us.user_id = u.user_id
     ${where}
     GROUP BY u.user_id, p.bio, p.location, p.profile_picture_url
     ORDER BY average_rating DESC, review_count DESC, u.full_name
     LIMIT 50`,
    params
  );

  res.json(rows);
}
/**
 * Deletes the account everywhere: the database rows (chats, skills, reviews...)
 * and the Firebase login. The user must have typed their password in the last
 * 5 minutes, so a stolen phone with an open session cannot do this.
 */
export async function deleteMe(req: AuthRequest, res: Response) {
  const fiveMinutesAgo = Math.floor(Date.now() / 1000) - 5 * 60;
  if (!req.authTime || req.authTime < fiveMinutesAgo) {
    return res.status(401).json({ error: 'Enter your password again to delete your account.', code: 'REAUTH_REQUIRED' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM users WHERE user_id = $1', [req.user!.user_id]);
    await firebaseAuth.deleteUser(req.user!.firebase_uid);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  res.status(204).send();
}
