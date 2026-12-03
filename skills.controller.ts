import { Response } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { AuthRequest } from '../models/types';
import { zodMessage } from '../lib';

export async function listSkills(req: AuthRequest, res: Response) {
  const q = (req.query.q as string | undefined)?.toLowerCase();
  const params: any[] = [];
  let where = '';
  if (q) {
    params.push(`%${q}%`);
    where = 'WHERE LOWER(s.skill_name) LIKE $1';
  }
  const { rows } = await pool.query(
    `SELECT s.skill_id, s.skill_name, c.category_id, c.category_name
     FROM skills s JOIN skill_categories c ON c.category_id = s.category_id
     ${where} ORDER BY s.skill_name LIMIT 100`,
    params
  );
  res.json(rows);
}

const createUserSkillSchema = z.object({
  skillName: z.string().trim().min(1, 'Enter a skill name').max(120),
  categoryName: z.string().trim().min(1, 'Enter a category').max(80),
  experienceYears: z.number().int().min(0).max(80),
  proficiency: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']),
  description: z.string().trim().max(1000).optional(),
});

export async function addUserSkill(req: AuthRequest, res: Response) {
  const parsed = createUserSkillSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: zodMessage(parsed.error) });
  const { skillName, categoryName, experienceYears, proficiency, description } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const cat = await client.query(
      `INSERT INTO skill_categories (category_name) VALUES ($1)
       ON CONFLICT (category_name) DO UPDATE SET category_name = EXCLUDED.category_name
       RETURNING category_id`,
      [categoryName]
    );
    const categoryId = cat.rows[0].category_id;

    const skill = await client.query(
      `INSERT INTO skills (skill_name, category_id) VALUES ($1, $2)
       ON CONFLICT (skill_name, category_id) DO UPDATE SET skill_name = EXCLUDED.skill_name
       RETURNING skill_id`,
      [skillName, categoryId]
    );
    const skillId = skill.rows[0].skill_id;

    const us = await client.query(
      `INSERT INTO user_skills (user_id, skill_id, experience_years, proficiency, description)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, skill_id) DO UPDATE
         SET experience_years = EXCLUDED.experience_years,
             proficiency = EXCLUDED.proficiency,
             description = EXCLUDED.description
       RETURNING *`,
      [req.user!.user_id, skillId, experienceYears, proficiency, description ?? null]
    );

    await client.query('COMMIT');
    res.status(201).json({ ...us.rows[0], skill_name: skillName, category_name: categoryName });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function getMySkills(req: AuthRequest, res: Response) {
  const { rows } = await pool.query(
    `SELECT us.user_skill_id, s.skill_name, c.category_name,
            us.experience_years, us.proficiency, us.description
     FROM user_skills us
     JOIN skills s ON s.skill_id = us.skill_id
     JOIN skill_categories c ON c.category_id = s.category_id
     WHERE us.user_id = $1`,
    [req.user!.user_id]
  );
  res.json(rows);
}