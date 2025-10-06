import express from 'express';
import { 
  createReport, 
  getMyReports,
  getUserReports, 
  getAllReports, 
  updateReportStatus, 
  getReportStats 
} from '../controllers/reportController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Create a new user report (requires authentication)
router.post('/', authenticateToken, createReport);

// Get user's own reports for status tracking
router.get('/my-reports', authenticateToken, getMyReports);

// Get reports for a specific user (admin only - commented out for now)
// router.get('/user/:userId', authenticateToken, getUserReports);

// Get all reports (admin only - commented out for now)
// router.get('/', authenticateToken, getAllReports);

// Update report status (admin only - commented out for now)
// router.put('/:reportId/status', authenticateToken, updateReportStatus);

// Get report statistics (admin only - commented out for now)
// router.get('/stats', authenticateToken, getReportStats);

export default router;
