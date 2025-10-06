import express from 'express';
import { submitRating, getUserRatings, getPendingRatings } from '../controllers/ratingController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Submit a rating and review
router.post('/submit', authenticateToken, submitRating);

// Get ratings for a specific user
router.get('/user/:userId', getUserRatings);

// Get pending ratings for the authenticated user
router.get('/pending', authenticateToken, getPendingRatings);

export default router;
