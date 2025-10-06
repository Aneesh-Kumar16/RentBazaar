import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    runMigration();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function runMigration() {
    try {
        console.log('\n=== Running Migration ===');
        
        // Find all rental requests with 'accepted' status that don't have tracking fields
        const acceptedRentals = await RentalRequest.find({
            status: 'accepted',
            $or: [
                { startDate: { $exists: false } },
                { endDate: { $exists: false } },
                { rentalDuration: { $exists: false } }
            ]
        });

        console.log(`Found ${acceptedRentals.length} rental requests to migrate`);

        if (acceptedRentals.length > 0) {
            for (const rental of acceptedRentals) {
                console.log(`Migrating rental ${rental._id} (${rental.productName})`);
                
                // Set default tracking fields for existing accepted rentals
                const startDate = rental.createdAt || new Date();
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + 5); // Default 5 days

                rental.startDate = startDate;
                rental.endDate = endDate;
                rental.rentalDuration = 5; // Default duration
                rental.status = 'active'; // Change from 'accepted' to 'active'
                rental.isCompleted = false;
                rental.completionNotificationSent = false;

                await rental.save();
                console.log(`✓ Migrated successfully`);
            }
            
            console.log('\n=== Migration completed successfully! ===');
        } else {
            console.log('\nNo rentals need migration');
        }

        // Show final state
        console.log('\n=== Final State ===');
        const allRentals = await RentalRequest.find({});
        allRentals.forEach((rental, index) => {
            console.log(`${index + 1}. ${rental.productName}`);
            console.log(`   Status: ${rental.status}`);
            console.log(`   StartDate: ${rental.startDate || 'Not set'}`);
            console.log(`   EndDate: ${rental.endDate || 'Not set'}`);
            console.log(`   Duration: ${rental.rentalDuration || 'Not set'} days`);
            console.log('');
        });
        
    } catch (error) {
        console.error('Error during migration:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 