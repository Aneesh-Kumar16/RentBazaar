import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    checkCameraStatus();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function checkCameraStatus() {
    try {
        console.log('\n=== Checking Camera Rental Status ===');
        
        const cameraRental = await RentalRequest.findOne({ productName: 'Camera' });
        
        if (cameraRental) {
            console.log(`Product: ${cameraRental.productName}`);
            console.log(`Status: ${cameraRental.status}`);
            console.log(`Created: ${cameraRental.createdAt}`);
            console.log(`StartDate: ${cameraRental.startDate}`);
            console.log(`EndDate: ${cameraRental.endDate}`);
            console.log(`Duration: ${cameraRental.rentalDuration} days`);
            console.log(`IsCompleted: ${cameraRental.isCompleted}`);
            
            const now = new Date();
            const endDate = new Date(cameraRental.endDate);
            
            console.log(`\nCurrent time: ${now}`);
            console.log(`End date: ${endDate}`);
            console.log(`Time difference: ${endDate - now} milliseconds`);
            
            if (endDate <= now) {
                console.log('✓ Rental period has ended - should be marked as completed');
                
                // Check if it should be automatically marked as completed
                if (cameraRental.status === 'active' && !cameraRental.isCompleted) {
                    console.log('⚠ Rental should be automatically marked as completed by the tracking system');
                }
            } else {
                console.log('✓ Rental period is still active');
            }
        } else {
            console.log('Camera rental not found');
        }
        
    } catch (error) {
        console.error('Error checking camera status:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 