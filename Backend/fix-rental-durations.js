import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';
import Product from './models/productModel.js';

dotenv.config();

mongoose.connect(process.env.DB_URI)
.then(() => {
    console.log('Connected to MongoDB');
    fixRentalDurations();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
});

async function fixRentalDurations() {
    try {
        console.log('\n=== Fixing Rental Durations ===');
        
        // Get all active rental requests
        const activeRentals = await RentalRequest.find({ status: 'active' }).populate('productID');
        
        console.log(`Found ${activeRentals.length} active rentals to fix\n`);
        
        for (const rental of activeRentals) {
            console.log(`Fixing rental: ${rental.productName}`);
            console.log(`   Current duration: ${rental.rentalDuration} days`);
            
            if (rental.productID && rental.productID.timePeriod) {
                const actualDuration = parseInt(rental.productID.timePeriod);
                console.log(`   Product timePeriod: ${rental.productID.timePeriod} days`);
                
                if (actualDuration !== rental.rentalDuration) {
                    // Update the rental with correct duration
                    rental.rentalDuration = actualDuration;
                    
                    // Recalculate end date based on actual duration
                    const startDate = rental.startDate || rental.createdAt;
                    const endDate = new Date(startDate);
                    endDate.setDate(endDate.getDate() + actualDuration);
                    
                    rental.startDate = startDate;
                    rental.endDate = endDate;
                    
                    await rental.save();
                    console.log(`   ✓ Updated to ${actualDuration} days`);
                } else {
                    console.log(`   ✓ Already correct (${actualDuration} days)`);
                }
            } else {
                console.log(`   ⚠ Product not found or timePeriod missing`);
            }
            console.log('');
        }
        
        console.log('=== Duration Fix Completed ===');
        
        // Show final state
        console.log('\n=== Final State ===');
        const finalRentals = await RentalRequest.find({ status: 'active' }).populate('productID');
        finalRentals.forEach((rental, index) => {
            console.log(`${index + 1}. ${rental.productName}`);
            console.log(`   Duration: ${rental.rentalDuration} days`);
            console.log(`   StartDate: ${rental.startDate}`);
            console.log(`   EndDate: ${rental.endDate}`);
            console.log(`   Product timePeriod: ${rental.productID?.timePeriod || 'N/A'}`);
            console.log('');
        });
        
    } catch (error) {
        console.error('Error fixing rental durations:', error);
    } finally {
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
} 