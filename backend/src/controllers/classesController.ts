import { Request, Response } from 'express';
import db from '../config/database';
import { Class, User, Enrollment } from '../types';

// GET /api/classes
export const getClasses = async (req: Request, res: Response): Promise<void> => {
  try {
    let result;
    if (req.user!.role === 'admin') {
      result = await db.query(
        `SELECT c.*, u.first_name AS teacher_first, u.last_name AS teacher_last
         FROM classes c LEFT JOIN users u ON c.teacher_id = u.id ORDER BY c.name`
      );
    } else if (req.user!.role === 'teacher') {
      result = await db.query(
        `SELECT c.*, u.first_name AS teacher_first, u.last_name AS teacher_last
         FROM classes c LEFT JOIN users u ON c.teacher_id = u.id
         WHERE c.teacher_id = $1 ORDER BY c.name`,
        [req.user!.id]
      );
    } else {
      result = await db.query(
        `SELECT c.*, u.first_name AS teacher_first, u.last_name AS teacher_last
         FROM classes c
         JOIN enrollments e ON e.class_id = c.id
         LEFT JOIN users u ON c.teacher_id = u.id
         WHERE e.student_id = $1 ORDER BY c.name`,
        [req.user!.id]
      );
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/classes/:id
export const getClassById = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT c.*, u.first_name AS teacher_first, u.last_name AS teacher_last
       FROM classes c LEFT JOIN users u ON c.teacher_id = u.id WHERE c.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Class not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/classes
export const createClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, subject, teacher_id, schedule } = req.body;
    if (!name) {
      res.status(400).json({ message: 'Class name is required' });
      return;
    }
    const result = await db.query<Class>(
      `INSERT INTO classes (name, description, subject, teacher_id, schedule)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, description || null, subject || null, teacher_id || null, schedule || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/classes/:id
export const updateClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, subject, teacher_id, schedule } = req.body;
    const result = await db.query<Class>(
      `UPDATE classes SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        subject = COALESCE($3, subject),
        teacher_id = COALESCE($4, teacher_id),
        schedule = COALESCE($5, schedule),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 RETURNING *`,
      [name, description, subject, teacher_id, schedule, req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Class not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/classes/:id
export const deleteClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query('DELETE FROM classes WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Class not found' });
      return;
    }
    res.json({ message: 'Class deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/classes/enroll
export const enrollStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { student_id, class_id } = req.body;
    if (!student_id || !class_id) {
      res.status(400).json({ message: 'student_id and class_id are required' });
      return;
    }
    const result = await db.query<Enrollment>(
      `INSERT INTO enrollments (student_id, class_id) VALUES ($1, $2)
       ON CONFLICT (student_id, class_id) DO NOTHING RETURNING *`,
      [student_id, class_id]
    );
    if (result.rows.length === 0) {
      res.status(400).json({ message: 'Student already enrolled' });
      return;
    }
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/classes/:classId/students
export const getClassStudents = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query<User>(
      `SELECT u.id, u.first_name, u.last_name, u.email, e.enrolled_at
       FROM enrollments e JOIN users u ON e.student_id = u.id
       WHERE e.class_id = $1 ORDER BY u.last_name`,
      [req.params.classId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
