import express from 'express';
import { createRentalRequest, updateRentalRequestStatus, getAllRentalRequests, deleteRentalRequest, cancelScheduledRentalRequest, getRentalStats, migrateRentalRequests, fixExistingRentalRequests, submitPaymentReceipt, confirmPayment, getPaymentReceipt, getRentalRequestById } from '../controllers/rentalRequestController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { uploadFiles } from '../middleware/multer.js'; 

const router = express.Router();

// Debug middleware to log all requests
router.use((req, res, next) => {
  console.log(`[RentalRequest] ${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});


router.post('/create', authMiddleware, createRentalRequest);
router.get('/', authMiddleware, getAllRentalRequests);
router.get('/:rentalRequestId', authMiddleware, getRentalRequestById);
router.get('/stats', authMiddleware, getRentalStats);
router.post('/migrate', authMiddleware, migrateRentalRequests);
router.post('/fix-existing', authMiddleware, fixExistingRentalRequests);
router.put('/:rentalRequestId/cancel', authMiddleware, cancelScheduledRentalRequest);
router.put('/:rentalRequestId/status', authMiddleware, updateRentalRequestStatus);
router.delete('/:rentalRequestId', authMiddleware, deleteRentalRequest);

// Payment confirmation routes
router.post('/:rentalRequestId/submit-payment', authMiddleware, uploadFiles, submitPaymentReceipt);
router.put('/:rentalRequestId/confirm-payment', authMiddleware, confirmPayment);
router.get('/:rentalRequestId/payment-receipt', authMiddleware, getPaymentReceipt);

// Test route to verify the cancel endpoint is accessible
router.get('/test-cancel', (req, res) => {
    res.json({ message: 'Cancel endpoint is accessible', timestamp: new Date().toISOString() });
});

// Test route without authentication to verify routing
router.get('/test-routing', (req, res) => {
    res.json({ 
        message: 'Rental request routing is working!', 
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        baseUrl: req.baseUrl
    });
});

export default router;
