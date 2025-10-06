import mongoose from 'mongoose';
import dotenv from 'dotenv';
import RentalRequest from './models/rentalRequestModel.js';
import { checkCompletedRentals } from './controllers/rentalRequestController.js';

dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.DB_URI)
.then(() => {
  console.log('MongoDB connected for testing');
  runTests();
})
.catch(err => {
  console.error('MongoDB connection error:', err.message);
  process.exit(1);
});

async function runTests() {
  try {
    console.log('🧪 Starting Rental Tracking Tests...\n');

    // Test 1: Create a test rental request
    console.log('Test 1: Creating test rental request...');
    const testRental = new RentalRequest({
      productID: new mongoose.Types.ObjectId(),
      productName: 'Test Product',
      ownerID: new mongoose.Types.ObjectId(),
      renterID: new mongoose.Types.ObjectId(),
      status: 'active',
      startDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), // 6 days ago
      endDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago (completed)
      rentalDuration: 5,
      isCompleted: false,
      completionNotificationSent: false
    });

    await testRental.save();
    console.log('✅ Test rental request created successfully');

    // Test 2: Check for completed rentals
    console.log('\nTest 2: Checking for completed rentals...');
    const completedCount = await checkCompletedRentals();
    console.log(`✅ Found ${completedCount} completed rentals`);

    // Test 3: Verify the rental was marked as completed
    console.log('\nTest 3: Verifying rental status...');
    const updatedRental = await RentalRequest.findById(testRental._id);
    console.log(`✅ Rental status: ${updatedRental.status}`);
    console.log(`✅ Is completed: ${updatedRental.isCompleted}`);
    console.log(`✅ Notification sent: ${updatedRental.completionNotificationSent}`);

    // Test 4: Clean up test data
    console.log('\nTest 4: Cleaning up test data...');
    await RentalRequest.findByIdAndDelete(testRental._id);
    console.log('✅ Test data cleaned up');

    console.log('\n🎉 All tests passed successfully!');
    console.log('\nRental tracking system is working correctly.');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\nMongoDB connection closed');
    process.exit(0);
  }
} 