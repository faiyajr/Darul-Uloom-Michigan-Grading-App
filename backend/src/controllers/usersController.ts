import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../config/database';
import { User } from '../types';

// GET /api/users?role=student   (admin only)
// Lists users, optionally filtered by role. Used for the admin list and dropdowns.
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role } = req.query;
    let result;
    if (role) {
      result = await db.query<User>(
        `SELECT id, first_name, last_name, email, role, phone, parent_id
         FROM users WHERE role = $1 ORDER BY last_name, first_name`,
        [role]
      );
    } else {
      result = await db.query<User>(
        `SELECT id, first_name, last_name, email, role, phone, parent_id
         FROM users ORDER BY role, last_name, first_name`
      );
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/users   (admin only)
// Admin creates a new account of any role.
export const createUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { first_name, last_name, email, password, role, phone, parent_id } = req.body;

    if (!first_name || !last_name || !email || !password || !role) {
      res.status(400).json({ message: 'first_name, last_name, email, password, and role are required' });
      return;
    }

    const validRoles = ['admin', 'teacher', 'student', 'parent'];
    if (!validRoles.includes(role)) {
      res.status(400).json({ message: 'Invalid role' });
      return;
    }

    const existing = await db.query<User>('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      res.status(400).json({ message: 'A user with this email already exists' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const result = await db.query<User>(
      `INSERT INTO users (first_name, last_name, email, password, role, phone, parent_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, first_name, last_name, email, role, phone, parent_id`,
      [first_name, last_name, email, hashed, role, phone || null, parent_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/users/:id   (admin only)
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    // Prevent an admin from deleting their own account
    if (Number(req.params.id) === req.user!.id) {
      res.status(400).json({ message: 'You cannot delete your own account' });
      return;
    }
    const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
