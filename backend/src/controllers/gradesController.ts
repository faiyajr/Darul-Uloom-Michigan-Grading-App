import { Request, Response } from 'express';
import db from '../config/database';
import { Grade } from '../types';

// POST /api/grades
export const createGrade = async (req: Request, res: Response): Promise<void> => {
  try {
    const { student_id, class_id, assignment_name, assignment_type, score, max_score, comments } = req.body;
    if (!student_id || !class_id || !assignment_name || score == null) {
      res.status(400).json({ message: 'Missing required fields' });
      return;
    }
    const result = await db.query<Grade>(
      `INSERT INTO grades (student_id, class_id, assignment_name, assignment_type, score, max_score, comments, graded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [student_id, class_id, assignment_name, assignment_type || 'homework', score, max_score || 100, comments || null, req.user!.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/grades/class/:classId
export const getGradesByClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT g.*, u.first_name, u.last_name
       FROM grades g JOIN users u ON g.student_id = u.id
       WHERE g.class_id = $1 ORDER BY g.created_at DESC`,
      [req.params.classId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/grades/student/:studentId
export const getGradesByStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT g.*, c.name AS class_name, c.subject
       FROM grades g JOIN classes c ON g.class_id = c.id
       WHERE g.student_id = $1 ORDER BY g.created_at DESC`,
      [req.params.studentId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/grades/class/:classId/statistics
export const getClassStatistics = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT
         COUNT(*) AS total_grades,
         ROUND(AVG(percentage), 2) AS average_percentage,
         ROUND(MAX(percentage), 2) AS highest,
         ROUND(MIN(percentage), 2) AS lowest
       FROM grades WHERE class_id = $1`,
      [req.params.classId]
    );
    const byType = await db.query(
      `SELECT assignment_type, ROUND(AVG(percentage), 2) AS avg_percentage, COUNT(*) AS count
       FROM grades WHERE class_id = $1 GROUP BY assignment_type`,
      [req.params.classId]
    );
    res.json({ summary: result.rows[0], byType: byType.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/grades/:id
export const updateGrade = async (req: Request, res: Response): Promise<void> => {
  try {
    const { assignment_name, assignment_type, score, max_score, comments } = req.body;
    const result = await db.query<Grade>(
      `UPDATE grades SET
        assignment_name = COALESCE($1, assignment_name),
        assignment_type = COALESCE($2, assignment_type),
        score = COALESCE($3, score),
        max_score = COALESCE($4, max_score),
        comments = COALESCE($5, comments),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 RETURNING *`,
      [assignment_name, assignment_type, score, max_score, comments, req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Grade not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/grades/:id
export const deleteGrade = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query('DELETE FROM grades WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Grade not found' });
      return;
    }
    res.json({ message: 'Grade deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
