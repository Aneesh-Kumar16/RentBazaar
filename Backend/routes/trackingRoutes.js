import express from 'express';
import rentalTracker from '../utils/rentalTracker.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// Get tracking system status
router.get('/status', authMiddleware, (req, res) => {
    try {
        const status = rentalTracker.getStatus();
        res.status(200).json({
            message: 'Tracking system status retrieved successfully',
            status
        });
    } catch (error) {
        console.error('Error getting tracking status:', error);
        res.status(500).json({ message: error.message });
    }
});

// Manually trigger a rental check
router.post('/check', authMiddleware, async (req, res) => {
    try {
        const completedCount = await rentalTracker.manualCheck();
        res.status(200).json({
            message: 'Manual rental check completed',
            completedRentals: completedCount
        });
    } catch (error) {
        console.error('Error in manual rental check:', error);
        res.status(500).json({ message: error.message });
    }
});

// Start the tracking system
router.post('/start', authMiddleware, (req, res) => {
    try {
        rentalTracker.start();
        res.status(200).json({
            message: 'Rental tracking system started successfully'
        });
    } catch (error) {
        console.error('Error starting tracking system:', error);
        res.status(500).json({ message: error.message });
    }
});

// Stop the tracking system
router.post('/stop', authMiddleware, (req, res) => {
    try {
        rentalTracker.stop();
        res.status(200).json({
            message: 'Rental tracking system stopped successfully'
        });
    } catch (error) {
        console.error('Error stopping tracking system:', error);
        res.status(500).json({ message: error.message });
    }
});

export default router; 