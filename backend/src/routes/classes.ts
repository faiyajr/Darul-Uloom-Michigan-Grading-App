import { Router } from 'express';
import * as ctrl from '../controllers/classesController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/', ctrl.getClasses);
router.post('/enroll', authorize('admin'), ctrl.enrollStudent);
router.get('/:classId/students', ctrl.getClassStudents);
router.get('/:id', ctrl.getClassById);
router.post('/', authorize('admin'), ctrl.createClass);
router.put('/:id', authorize('admin'), ctrl.updateClass);
router.delete('/:id', authorize('admin'), ctrl.deleteClass);

export default router;
