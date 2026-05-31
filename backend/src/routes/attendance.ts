import { Router } from 'express';
import * as ctrl from '../controllers/attendanceController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.post('/', authorize('teacher', 'admin'), ctrl.markAttendance);
router.get('/class/:classId/date/:date', ctrl.getAttendanceByClassDate);
router.get('/class/:classId/statistics', ctrl.getAttendanceStatistics);
router.get('/student/:studentId', ctrl.getStudentAttendance);

export default router;
