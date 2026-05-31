import { Request, Response } from 'express';
import db from '../config/database';
import { Attendance } from '../types';

interface AttendanceInput {
  student_id: number;
  class_id: number;
  date: string;
  status: string;
  notes?: string;
}

// POST /api/attendance  (single or bulk array)
export const markAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const records: AttendanceInput[] = Array.isArray(req.body) ? req.body : [req.body];
    const saved: Attendance[] = [];

    for (const r of records) {
      const { student_id, class_id, date, status, notes } = r;
      if (!student_id || !class_id || !date || !status) {
        res.status(400).json({ message: 'Missing required fields in one or more records' });
        return;
      }
      const result = await db.query<Attendance>(
        `INSERT INTO attendance (student_id, class_id, date, status, notes, marked_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (student_id, class_id, date)
         DO UPDATE SET status = EXCLUDED.status, notes = EXCLUDED.notes, marked_by = EXCLUDED.marked_by
         RETURNING *`,
        [student_id, class_id, date, status, notes || null, req.user!.id]
      );
      saved.push(result.rows[0]);
    }
    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/attendance/class/:classId/date/:date
export const getAttendanceByClassDate = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT a.*, u.first_name, u.last_name
       FROM attendance a JOIN users u ON a.student_id = u.id
       WHERE a.class_id = $1 AND a.date = $2 ORDER BY u.last_name`,
      [req.params.classId, req.params.date]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/attendance/student/:studentId
export const getStudentAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT a.*, c.name AS class_name
       FROM attendance a JOIN classes c ON a.class_id = c.id
       WHERE a.student_id = $1 ORDER BY a.date DESC`,
      [req.params.studentId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/attendance/class/:classId/statistics
export const getAttendanceStatistics = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query<{ status: string; count: string }>(
      `SELECT status, COUNT(*) AS count
       FROM attendance WHERE class_id = $1 GROUP BY status`,
      [req.params.classId]
    );
    const total = result.rows.reduce((sum, r) => sum + parseInt(r.count, 10), 0);
    res.json({ total, breakdown: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
