import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    testMigration();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function testMigration() {
    try {
        console.log('\n=== Testing Migration ===');
        
        // Check current state
        console.log('\n1. Current rental requests:');
        const allRentals = await RentalRequest.find({});
        allRentals.forEach((rental, index) => {
            console.log(`   ${index + 1}. ID: ${rental._id}`);
            console.log(`      Status: ${rental.status}`);
            console.log(`      Product: ${rental.productName}`);
            console.log(`      StartDate: ${rental.startDate || 'Not set'}`);
            console.log(`      EndDate: ${rental.endDate || 'Not set'}`);
            console.log(`      Duration: ${rental.rentalDuration || 'Not set'}`);
            console.log('');
        });

        // Find rentals that need migration
        console.log('\n2. Rentals that need migration:');
        const acceptedRentals = await RentalRequest.find({
            status: 'accepted',
            $or: [
                { startDate: { $exists: false } },
                { endDate: { $exists: false } },
                { rentalDuration: { $exists: false } }
            ]
        });
        
        console.log(`   Found ${acceptedRentals.length} rentals to migrate`);
        
        if (acceptedRentals.length > 0) {
            console.log('\n3. Migrating rentals...');
            
            for (const rental of acceptedRentals) {
                console.log(`   Migrating rental ${rental._id} (${rental.productName})`);
                
                // Set default tracking fields
                const startDate = rental.createdAt || new Date();
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + 5); // Default 5 days

                rental.startDate = startDate;
                rental.endDate = endDate;
                rental.rentalDuration = 5;
                rental.status = 'active';
                rental.isCompleted = false;
                rental.completionNotificationSent = false;

                await rental.save();
                console.log(`   ✓ Migrated successfully`);
            }
            
            console.log('\n4. Migration completed!');
        } else {
            console.log('\n3. No rentals need migration');
        }

        // Check final state
        console.log('\n5. Final state:');
        const finalRentals = await RentalRequest.find({});
        finalRentals.forEach((rental, index) => {
            console.log(`   ${index + 1}. ID: ${rental._id}`);
            console.log(`      Status: ${rental.status}`);
            console.log(`      Product: ${rental.productName}`);
            console.log(`      StartDate: ${rental.startDate || 'Not set'}`);
            console.log(`      EndDate: ${rental.endDate || 'Not set'}`);
            console.log(`      Duration: ${rental.rentalDuration || 'Not set'}`);
            console.log('');
        });

        console.log('\n=== Test completed ===');
        
    } catch (error) {
        console.error('Error during migration test:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 