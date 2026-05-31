import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import classesRoutes from './routes/classes';
import assignmentsRoutes from './routes/assignments';
import gradesRoutes from './routes/grades';
import attendanceRoutes from './routes/attendance';
import messagesRoutes from './routes/messages';

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/assignments', assignmentsRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/messages', messagesRoutes);

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date() });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
