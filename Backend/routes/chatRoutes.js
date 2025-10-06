import express from 'express';
import {
  getConversations,
  getMessages,
  createConversation,
  sendMessage,
  markAsRead,
  getUnreadCount,
  getConversationById
} from '../controllers/chatController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Get all conversations for the authenticated user
router.get('/conversations', getConversations);

// Get a specific conversation by ID
router.get('/conversations/:conversationId', getConversationById);

// Get messages for a specific conversation
router.get('/conversations/:conversationId/messages', getMessages);

// Create a new conversation
router.post('/conversations', createConversation);

// Send a message
router.post('/messages', sendMessage);

// Mark conversation as read
router.put('/conversations/:conversationId/read', markAsRead);

// Get unread count
router.get('/unread-count', getUnreadCount);

export default router; 