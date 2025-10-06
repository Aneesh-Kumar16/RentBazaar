import express from 'express';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';
import adminController from '../controllers/adminController.js';

const router = express.Router();

// Apply admin authentication to all routes
router.use(authenticateToken);
router.use(requireAdmin);

// Dashboard routes
router.get('/dashboard/stats', adminController.getDashboardStats);
router.get('/dashboard/activity', adminController.getRecentActivity);

// User management routes
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserById);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.post('/users/:id/suspend', adminController.suspendUser);
router.post('/users/:id/activate', adminController.activateUser);
router.delete('/users/:id', adminController.deleteUser);

// Product management routes
router.get('/products', adminController.getProducts);
router.get('/products/:id', adminController.getProductById);
router.patch('/products/:id/approve', adminController.approveProduct);
router.patch('/products/:id/reject', adminController.rejectProduct);
router.delete('/products/:id', adminController.deleteProduct);

// Rental management routes
router.get('/rentals', adminController.getRentals);
router.get('/rentals/:id', adminController.getRentalById);
router.patch('/rentals/:id/status', adminController.updateRentalStatus);
router.post('/rentals/:id/intervene', adminController.interveneRental);

// Payment management routes
router.get('/payments', adminController.getPayments);
router.get('/payments/:id', adminController.getPaymentById);
router.get('/payments/stats', adminController.getPaymentStats);
router.patch('/payments/:id/status', adminController.updatePaymentStatus);
router.get('/payments/:id/receipt', adminController.getPaymentReceipt);

// Report management routes
router.get('/reports', adminController.getReports);
router.get('/reports/:id', adminController.getReportById);
router.patch('/reports/:id', adminController.updateReportStatus);
router.post('/reports/:id/escalate', adminController.escalateReport);


// Communication routes
router.get('/communications/chat', adminController.getChatMessages);
router.post('/communications/announcements', adminController.sendAnnouncement);
router.get('/communications/tickets', adminController.getSupportTickets);
router.patch('/communications/tickets/:id', adminController.updateTicketStatus);

// Analytics routes
router.get('/analytics/users', adminController.getUserAnalytics);
router.get('/analytics/products', adminController.getProductAnalytics);
router.get('/analytics/geographic', adminController.getGeographicAnalytics);

// System routes
router.get('/system/logs', adminController.getActivityLogs);
router.get('/export/:type', adminController.exportData);

export default router;
