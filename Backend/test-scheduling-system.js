import mongoose from 'mongoose';
import RentalRequest from './models/rentalRequestModel.js';
import Product from './models/productModel.js';
import { activateScheduledRentals, checkCompletedRentals } from './controllers/rentalRequestController.js';

// Test the new scheduling system
async function testSchedulingSystem() {
    try {
        // Connect to MongoDB
        await mongoose.connect('mongodb://localhost:27017/rentbazaar');
        console.log('Connected to MongoDB');

        // Test 1: Check for scheduled rentals to activate
        console.log('\n=== Testing Scheduled Rental Activation ===');
        const activatedCount = await activateScheduledRentals();
        console.log(`Activated ${activatedCount} scheduled rentals`);

        // Test 2: Check for completed rentals
        console.log('\n=== Testing Completed Rental Detection ===');
        const completedCount = await checkCompletedRentals();
        console.log(`Processed ${completedCount} completed rentals`);

        // Test 3: Check current rental requests
        console.log('\n=== Current Rental Requests ===');
        const allRequests = await RentalRequest.find()
            .populate('productID', 'name')
            .populate('ownerID', 'username')
            .populate('renterID', 'username')
            .sort({ createdAt: -1 });

        console.log(`Total rental requests: ${allRequests.length}`);
        
        allRequests.forEach((request, index) => {
            console.log(`\nRequest ${index + 1}:`);
            console.log(`  Product: ${request.productID?.name || 'Unknown'}`);
            console.log(`  Owner: ${request.ownerID?.username || 'Unknown'}`);
            console.log(`  Renter: ${request.renterID?.username || 'Unknown'}`);
            console.log(`  Status: ${request.status}`);
            console.log(`  Is Scheduled: ${request.isScheduled}`);
            if (request.isScheduled) {
                console.log(`  Scheduled Start: ${request.scheduledStartDate?.toLocaleDateString() || 'N/A'}`);
                console.log(`  Scheduled End: ${request.scheduledEndDate?.toLocaleDateString() || 'N/A'}`);
            }
            if (request.startDate) {
                console.log(`  Actual Start: ${request.startDate.toLocaleDateString()}`);
                console.log(`  Actual End: ${request.endDate?.toLocaleDateString() || 'N/A'}`);
            }
        });

        console.log('\n=== Test Complete ===');
        
    } catch (error) {
        console.error('Test failed:', error);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    }
}

// Run the test
testSchedulingSystem();

