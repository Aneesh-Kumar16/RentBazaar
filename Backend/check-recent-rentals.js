import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    checkRecentRentals();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function checkRecentRentals() {
    try {
        console.log('\n=== Checking Recent Rental Requests ===');
        
        // Get all rental requests, sorted by creation date (newest first)
        const allRentals = await RentalRequest.find({}).sort({ createdAt: -1 });
        
        console.log(`Total rental requests: ${allRentals.length}\n`);
        
        allRentals.forEach((rental, index) => {
            console.log(`${index + 1}. ${rental.productName}`);
            console.log(`   ID: ${rental._id}`);
            console.log(`   Status: ${rental.status}`);
            console.log(`   Created: ${rental.createdAt}`);
            console.log(`   StartDate: ${rental.startDate || 'Not set'}`);
            console.log(`   EndDate: ${rental.endDate || 'Not set'}`);
            console.log(`   Duration: ${rental.rentalDuration || 'Not set'} days`);
            console.log(`   IsCompleted: ${rental.isCompleted}`);
            console.log(`   CompletionNotificationSent: ${rental.completionNotificationSent}`);
            console.log('');
        });
        
        // Check for rentals that might need migration
        const needsMigration = allRentals.filter(rental => 
            rental.status === 'accepted' && 
            (!rental.startDate || !rental.endDate || !rental.rentalDuration)
        );
        
        if (needsMigration.length > 0) {
            console.log(`\n=== Rentals that need migration: ${needsMigration.length} ===`);
            needsMigration.forEach((rental, index) => {
                console.log(`${index + 1}. ${rental.productName} (${rental._id})`);
            });
        } else {
            console.log('\n=== All rentals are properly configured ===');
        }
        
    } catch (error) {
        console.error('Error checking recent rentals:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 