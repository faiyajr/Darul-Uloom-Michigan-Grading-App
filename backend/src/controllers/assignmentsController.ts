import { Request, Response } from 'express';
import { PoolClient } from 'pg';
import db, { pool } from '../config/database';
import { Assignment, Grade } from '../types';

interface RosterGradeInput {
  student_id: number;
  score: number | string | null;
  comments?: string;
}

// POST /api/assignments
export const createAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { class_id, name, assignment_type, max_score, due_date, instructions } = req.body;
    if (!class_id || !name) {
      res.status(400).json({ message: 'class_id and name are required' });
      return;
    }
    const result = await db.query<Assignment>(
      `INSERT INTO assignments (class_id, name, assignment_type, max_score, due_date, instructions, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [class_id, name, assignment_type || 'homework', max_score || 100, due_date || null, instructions || null, req.user!.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/assignments/class/:classId
export const getAssignmentsByClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT a.*, COUNT(g.id) AS graded_count
       FROM assignments a
       LEFT JOIN grades g ON g.assignment_id = a.id
       WHERE a.class_id = $1
       GROUP BY a.id
       ORDER BY a.due_date DESC NULLS LAST, a.created_at DESC`,
      [req.params.classId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/assignments/:id
export const getAssignmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query<Assignment>('SELECT * FROM assignments WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Assignment not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/assignments/:id/roster
export const getRoster = async (req: Request, res: Response): Promise<void> => {
  try {
    const assignment = await db.query<Assignment>('SELECT * FROM assignments WHERE id = $1', [req.params.id]);
    if (assignment.rows.length === 0) {
      res.status(404).json({ message: 'Assignment not found' });
      return;
    }
    const roster = await db.query(
      `SELECT u.id AS student_id, u.first_name, u.last_name,
              g.id AS grade_id, g.score, g.comments, g.percentage
       FROM enrollments e
       JOIN users u ON e.student_id = u.id
       LEFT JOIN grades g ON g.assignment_id = $1 AND g.student_id = u.id
       WHERE e.class_id = $2
       ORDER BY u.last_name, u.first_name`,
      [req.params.id, assignment.rows[0].class_id]
    );
    res.json({ assignment: assignment.rows[0], roster: roster.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/assignments/:id/grade
export const gradeRoster = async (req: Request, res: Response): Promise<void> => {
  const client: PoolClient = await pool.connect();
  try {
    const { grades } = req.body as { grades: RosterGradeInput[] };
    if (!Array.isArray(grades)) {
      res.status(400).json({ message: 'grades must be an array' });
      return;
    }

    const a = await client.query<Assignment>('SELECT * FROM assignments WHERE id = $1', [req.params.id]);
    if (a.rows.length === 0) {
      res.status(404).json({ message: 'Assignment not found' });
      return;
    }
    const assignment = a.rows[0];

    await client.query('BEGIN');
    const saved: Grade[] = [];
    for (const g of grades) {
      if (g.score === '' || g.score == null) continue;
      const result = await client.query<Grade>(
        `INSERT INTO grades
           (student_id, class_id, assignment_id, assignment_name, assignment_type, score, max_score, comments, graded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (student_id, assignment_id)
         DO UPDATE SET score = EXCLUDED.score, comments = EXCLUDED.comments,
                       max_score = EXCLUDED.max_score, updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [g.student_id, assignment.class_id, assignment.id, assignment.name,
         assignment.assignment_type, g.score, assignment.max_score, g.comments || null, req.user!.id]
      );
      saved.push(result.rows[0]);
    }
    await client.query('COMMIT');
    res.json({ saved_count: saved.length, grades: saved });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
};

// PUT /api/assignments/:id
export const updateAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, assignment_type, max_score, due_date, instructions } = req.body;
    const result = await db.query<Assignment>(
      `UPDATE assignments SET
        name = COALESCE($1, name),
        assignment_type = COALESCE($2, assignment_type),
        max_score = COALESCE($3, max_score),
        due_date = COALESCE($4, due_date),
        instructions = COALESCE($5, instructions),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 RETURNING *`,
      [name, assignment_type, max_score, due_date, instructions, req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Assignment not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/assignments/:id
export const deleteAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query('DELETE FROM assignments WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Assignment not found' });
      return;
    }
    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
