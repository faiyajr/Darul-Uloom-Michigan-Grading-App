import { Request, Response } from 'express';
import db from '../config/database';
import { Message } from '../types';

// POST /api/messages
export const sendMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { recipient_id, subject, body } = req.body;
    if (!recipient_id || !body) {
      res.status(400).json({ message: 'recipient_id and body are required' });
      return;
    }
    const result = await db.query<Message>(
      `INSERT INTO messages (sender_id, recipient_id, subject, body)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.user!.id, recipient_id, subject || null, body]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/messages/inbox
export const getInbox = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT m.*, u.first_name AS sender_first, u.last_name AS sender_last
       FROM messages m JOIN users u ON m.sender_id = u.id
       WHERE m.recipient_id = $1 ORDER BY m.created_at DESC`,
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/messages/sent
export const getSent = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT m.*, u.first_name AS recipient_first, u.last_name AS recipient_last
       FROM messages m JOIN users u ON m.recipient_id = u.id
       WHERE m.sender_id = $1 ORDER BY m.created_at DESC`,
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/messages/unread-count
export const getUnreadCount = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query<{ count: string }>(
      'SELECT COUNT(*) AS count FROM messages WHERE recipient_id = $1 AND is_read = FALSE',
      [req.user!.id]
    );
    res.json({ count: parseInt(result.rows[0].count, 10) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/messages/:id
export const getMessageById = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query<Message>(
      `SELECT m.*, s.first_name AS sender_first, s.last_name AS sender_last,
              r.first_name AS recipient_first, r.last_name AS recipient_last
       FROM messages m
       JOIN users s ON m.sender_id = s.id
       JOIN users r ON m.recipient_id = r.id
       WHERE m.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }
    const msg = result.rows[0];
    if (msg.sender_id !== req.user!.id && msg.recipient_id !== req.user!.id) {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }
    res.json(msg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/messages/:id/read
export const markAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query<Message>(
      `UPDATE messages SET is_read = TRUE
       WHERE id = $1 AND recipient_id = $2 RETURNING *`,
      [req.params.id, req.user!.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
