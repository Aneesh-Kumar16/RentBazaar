import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { checkCompletedRentals } from './controllers/rentalRequestController.js';
import User from './models/userModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    runCompletionCheck();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function runCompletionCheck() {
    try {
        console.log('\n=== Running Completion Check ===');
        
        const completedCount = await checkCompletedRentals();
        
        console.log(`\nCompleted rentals processed: ${completedCount}`);
        
        if (completedCount > 0) {
            console.log('✓ Rentals have been marked as completed and notifications sent');
        } else {
            console.log('✓ No rentals needed to be marked as completed');
        }
        
    } catch (error) {
        console.error('Error running completion check:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 