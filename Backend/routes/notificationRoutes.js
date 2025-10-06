import express from 'express';
import { getNotifications, markNotificationAsSeen } from '../controllers/notificationController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authMiddleware, getNotifications);

router.put('/:notificationId/seen', authMiddleware, markNotificationAsSeen);

export default router;
