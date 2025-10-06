import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    completeCameraRental();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function completeCameraRental() {
    try {
        console.log('\n=== Manually Completing Camera Rental ===');
        
        const cameraRental = await RentalRequest.findOne({ productName: 'Camera' });
        
        if (cameraRental) {
            console.log(`Found Camera rental: ${cameraRental._id}`);
            console.log(`Current status: ${cameraRental.status}`);
            
            // Mark as completed
            cameraRental.status = 'completed';
            cameraRental.isCompleted = true;
            cameraRental.completionNotificationSent = true;
            
            await cameraRental.save();
            
            console.log('✓ Camera rental marked as completed');
            console.log(`New status: ${cameraRental.status}`);
        } else {
            console.log('Camera rental not found');
        }
        
    } catch (error) {
        console.error('Error completing camera rental:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 