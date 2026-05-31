import { Router } from 'express';
import * as ctrl from '../controllers/usersController';
import { protect, authorize } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/', authorize('admin'), ctrl.getUsers);
router.post('/', authorize('admin'), ctrl.createUser);
router.delete('/:id', authorize('admin'), ctrl.deleteUser);

export default router;
