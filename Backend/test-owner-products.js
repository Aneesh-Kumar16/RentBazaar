import mongoose from 'mongoose';
import RentalRequest from './models/rentalRequestModel.js';
import Product from './models/productModel.js';

// Test the new owner products endpoint
async function testOwnerProducts() {
    try {
        // Connect to MongoDB
        await mongoose.connect('mongodb://localhost:27017/rentbazaar');
        console.log('Connected to MongoDB');

        // Test: Get all products for a specific owner
        console.log('\n=== Testing Owner Products Endpoint Logic ===');
        
        // Find a product with an owner
        const sampleProduct = await Product.findOne().populate('ownerID', 'username');
        if (!sampleProduct) {
            console.log('No products found in database');
            return;
        }
        
        const ownerId = sampleProduct.ownerID._id;
        console.log(`Testing with owner: ${sampleProduct.ownerID.username} (${ownerId})`);
        
        // Get all products owned by this user
        const products = await Product.find({ ownerID: ownerId })
            .populate('ownerID', 'username personalPicture location')
            .sort({ createdAt: -1 });
        
        console.log(`Found ${products.length} products for this owner`);
        
        // Get rental requests for these products
        const productIds = products.map(p => p._id);
        const rentalRequests = await RentalRequest.find({
            productID: { $in: productIds },
            status: { $in: ['pending', 'accepted', 'active'] }
        }).populate('renterID', 'username');
        
        console.log(`Found ${rentalRequests.length} rental requests for these products`);
        
        // Add rental status information to each product
        const productsWithStatus = products.map(product => {
            const productRentals = rentalRequests.filter(req => 
                req.productID.toString() === product._id.toString()
            );
            
            const productObj = product.toObject();
            
            if (productRentals.length > 0) {
                const latestRental = productRentals[0];
                productObj.rentalStatus = {
                    status: latestRental.status,
                    isScheduled: latestRental.isScheduled,
                    renter: latestRental.renterID,
                    scheduledStartDate: latestRental.scheduledStartDate,
                    scheduledEndDate: latestRental.scheduledEndDate,
                    startDate: latestRental.startDate,
                    endDate: latestRental.endDate
                };
            } else {
                productObj.rentalStatus = null;
            }
            
            return productObj;
        });
        
        // Display results
        productsWithStatus.forEach((product, index) => {
            console.log(`\nProduct ${index + 1}: ${product.name}`);
            console.log(`  Owner: ${product.ownerID.username}`);
            if (product.rentalStatus) {
                console.log(`  Rental Status: ${product.rentalStatus.status}`);
                console.log(`  Is Scheduled: ${product.rentalStatus.isScheduled}`);
                if (product.rentalStatus.isScheduled) {
                    console.log(`  Scheduled Start: ${product.rentalStatus.scheduledStartDate?.toLocaleDateString() || 'N/A'}`);
                    console.log(`  Scheduled End: ${product.rentalStatus.scheduledEndDate?.toLocaleDateString() || 'N/A'}`);
                }
                if (product.rentalStatus.renter) {
                    console.log(`  Renter: ${product.rentalStatus.renter.username}`);
                }
            } else {
                console.log(`  Rental Status: Available`);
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
testOwnerProducts();

