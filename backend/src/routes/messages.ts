import { Router } from 'express';
import * as ctrl from '../controllers/messagesController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.post('/', ctrl.sendMessage);
router.get('/inbox', ctrl.getInbox);
router.get('/sent', ctrl.getSent);
router.get('/unread-count', ctrl.getUnreadCount);
router.put('/:id/read', ctrl.markAsRead);
router.get('/:id', ctrl.getMessageById);

export default router;
