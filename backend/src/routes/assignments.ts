import { Router } from 'express';
import * as ctrl from '../controllers/assignmentsController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.post('/', authorize('teacher', 'admin'), ctrl.createAssignment);
router.get('/class/:classId', ctrl.getAssignmentsByClass);
router.get('/:id/roster', authorize('teacher', 'admin'), ctrl.getRoster);
router.post('/:id/grade', authorize('teacher', 'admin'), ctrl.gradeRoster);
router.get('/:id', ctrl.getAssignmentById);
router.put('/:id', authorize('teacher', 'admin'), ctrl.updateAssignment);
router.delete('/:id', authorize('teacher', 'admin'), ctrl.deleteAssignment);

export default router;
