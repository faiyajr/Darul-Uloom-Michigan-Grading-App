import { Router } from 'express';
import * as ctrl from '../controllers/gradesController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.post('/', authorize('teacher', 'admin'), ctrl.createGrade);
router.get('/class/:classId/statistics', ctrl.getClassStatistics);
router.get('/class/:classId', ctrl.getGradesByClass);
router.get('/student/:studentId', ctrl.getGradesByStudent);
router.put('/:id', authorize('teacher', 'admin'), ctrl.updateGrade);
router.delete('/:id', authorize('teacher', 'admin'), ctrl.deleteGrade);

export default router;
