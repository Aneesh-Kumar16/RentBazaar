import RentalRequest from '../models/rentalRequestModel.js';
import Product from '../models/productModel.js'; 
import { createNotification }  from './notificationController.js';
import mongoose from 'mongoose';
import multer from 'multer';
import path from 'path'; 

export const createRentalRequest = async (req, res) => {
    const { productId, isScheduled, scheduledStartDate, scheduledEndDate, scheduledDuration, renterID } = req.body; 
    
    
    const renterId = renterID || req.renterId;
    
    console.log('=== CREATE RENTAL REQUEST DEBUG ===');
    console.log('Product ID:', productId);
    console.log('Renter ID from body:', renterID);
    console.log('Renter ID from JWT:', req.renterId);
    console.log('Final renter ID to be used:', renterId); 

    try {
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        if (product.ownerID.toString() === renterId.toString()) {
            return res.status(400).json({ message: 'You cannot rent your own product' });
        }

        // Validate scheduled rental data
        if (isScheduled) {
            if (!scheduledStartDate || !scheduledEndDate || !scheduledDuration) {
                return res.status(400).json({ message: 'Scheduled rental requires start date, end date, and duration' });
            }
            
            const startDate = new Date(scheduledStartDate);
            const endDate = new Date(scheduledEndDate);
            
            if (endDate <= startDate) {
                return res.status(400).json({ message: 'End date must be after start date' });
            }
            
            if (scheduledDuration <= 0) {
                return res.status(400).json({ message: 'Duration must be greater than 0' });
            }
        }

        // scheduling conflicts
        if (isScheduled) {
            const startDate = new Date(scheduledStartDate);
            const endDate = new Date(scheduledEndDate);
            
            // find existing scheduled or active rentals for this product
            const existingRentals = await RentalRequest.find({
                productID: productId,
                status: { $in: ['accepted', 'active'] },
                $or: [
                    {
                        isScheduled: true,
                        $or: [
                            {
                                scheduledStartDate: { $lte: endDate },
                                scheduledEndDate: { $gte: startDate }
                            }
                        ]
                    },
                    {
                        isScheduled: false,
                        status: 'active',
                        startDate: { $lte: endDate },
                        endDate: { $gte: startDate }
                    }
                ]
            });

            if (existingRentals.length > 0) {
                const conflictingRental = existingRentals[0];
                let conflictMessage = 'This product is already scheduled for rent during the requested dates.';
                
                if (conflictingRental.isScheduled) {
                    const conflictStart = new Date(conflictingRental.scheduledStartDate).toLocaleDateString();
                    const conflictEnd = new Date(conflictingRental.scheduledEndDate).toLocaleDateString();
                    conflictMessage = `This product is scheduled for rent from ${conflictStart} to ${conflictEnd}. Please choose different dates.`;
                } else {
                    const conflictStart = new Date(conflictingRental.startDate).toLocaleDateString();
                    const conflictEnd = new Date(conflictingRental.endDate).toLocaleDateString();
                    conflictMessage = `This product is currently rented from ${conflictStart} to ${conflictEnd}. Please choose different dates.`;
                }
                
                return res.status(409).json({ message: conflictMessage });
            }
        } else {
            const existingActiveRentals = await RentalRequest.find({
                productID: productId,
                status: { $in: ['active', 'accepted'] }
            });

            if (existingActiveRentals.length > 0) {
                return res.status(409).json({ message: 'This product is currently not available for immediate rental.' });
            }
        }

        const newRequest = new RentalRequest({
            productID: productId,
            productName: product.name, 
            ownerID: product.ownerID,
            renterID: renterId,
            status: 'pending',
            isScheduled: isScheduled || false,
            scheduledStartDate: isScheduled ? scheduledStartDate : null,
            scheduledEndDate: isScheduled ? scheduledEndDate : null,
            scheduledDuration: isScheduled ? scheduledDuration : null,
        });
        
        await newRequest.save();
        
        const requestType = isScheduled ? 'scheduled rental' : 'rental';
        await createNotification(
            product.ownerID, 
            `You have a new ${requestType} request for your product "${product.name}" from ${renterId}.`, 
            newRequest._id
        );

        res.status(201).json({ message: 'Rental request created successfully', rentalRequest: newRequest });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateRentalRequestStatus = async (req, res) => {
    const { rentalRequestId } = req.params;
    const { status, rentalDuration, ownerID } = req.body; 

    console.log('=== UPDATE RENTAL REQUEST STATUS DEBUG ===');
    console.log('Params:', req.params);
    console.log('Body:', req.body);
    console.log('Owner ID from body:', ownerID);
    console.log('Owner ID from JWT:', req.ownerId);
    console.log('User ID from JWT:', req.userId);

    if (!['accepted', 'rejected', 'active', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId);
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }
        
        // Use ownerID from form data if provided, otherwise fall back to JWT token
        const finalOwnerId = ownerID || req.ownerId;
        
        console.log('Final ownerId to be used for authorization:', finalOwnerId);
        
        if (!finalOwnerId) {
            console.log('ERROR: No ownerID found in form data or JWT token');
            return res.status(403).json({ message: 'Authorization failed: ownerID is required.' });
        }
        
        if (rentalRequest.ownerID.toString() !== finalOwnerId.toString()) {
            console.log('Authorization failed: Rental request ownerID:', rentalRequest.ownerID.toString(), 'User ownerID:', finalOwnerId.toString());
            return res.status(403).json({ message: 'You are not authorized to update this request' });
        }

        rentalRequest.status = status;
        
        // handle based on whether it's scheduled or immediate
        if (status === 'accepted') {
            if (rentalRequest.isScheduled) {
                // for scheduled rentals use the scheduled dates
                rentalRequest.startDate = rentalRequest.scheduledStartDate;
                rentalRequest.endDate = rentalRequest.scheduledEndDate;
                rentalRequest.rentalDuration = rentalRequest.scheduledDuration;
                rentalRequest.status = 'accepted'; 
                
                await createNotification(
                    rentalRequest.renterID, 
                    `Your scheduled rental request for "${rentalRequest.productName}" has been accepted! Please submit your payment receipt to confirm the rental. Scheduled for ${rentalRequest.scheduledStartDate.toLocaleDateString()} to ${rentalRequest.scheduledEndDate.toLocaleDateString()}.`, 
                    rentalRequest._id
                );
            } else {
                if (rentalDuration) {
                    const startDate = new Date();
                    const endDate = new Date();
                    endDate.setDate(endDate.getDate() + rentalDuration);
                    
                    rentalRequest.startDate = startDate;
                    rentalRequest.endDate = endDate;
                    rentalRequest.rentalDuration = rentalDuration;
                    rentalRequest.status = 'accepted'; 
                    
                    await createNotification(
                        rentalRequest.renterID, 
                        `Your rental request for "${rentalRequest.productName}" has been accepted! Please submit your payment receipt to confirm the rental. Rental period: ${rentalDuration} days.`, 
                        rentalRequest._id
                    );
                } else {
                    return res.status(400).json({ message: 'Rental duration is required for immediate rentals' });
                }
            }
        }
        
        if (status === 'completed') {
            rentalRequest.isCompleted = true;
            rentalRequest.status = 'completed';
        }
        
        await rentalRequest.save();
        res.status(200).json({ message: 'Rental request status updated', rentalRequest });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getRentalRequestById = async (req, res) => {
    const { rentalRequestId } = req.params;
    const userId = req.userId;

    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId)
            .populate('productID', 'name price image timePeriod location ownerID')
            .populate('renterID', 'username email phone location personalPicture')
            .populate('ownerID', 'username email phone location personalPicture');
        
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }

        const isOwner = rentalRequest.ownerID._id.toString() === userId.toString();
        const isRenter = rentalRequest.renterID._id.toString() === userId.toString();

        if (!isOwner && !isRenter) {
            return res.status(403).json({ message: 'You can only view your own rental requests' });
        }

        res.status(200).json(rentalRequest);
    } catch (error) {
        console.error('Error getting rental request:', error);
        res.status(500).json({ message: error.message });
    }
};

export const getAllRentalRequests = async (req, res) => {    
    const userId = req.ownerId || req.renterId || req.userId || req.user?.id;
    const { role } = req.query; 

    console.log('=== GET ALL RENTAL REQUESTS DEBUG ===');
    console.log('User ID:', userId);
    console.log('Requested role:', role);
    console.log('JWT token user role:', req.user?.role);

    try {
        let query = {};
        
        if (role === 'owner') {
            query = { ownerID: userId };
            console.log('Filtering for owner role - showing requests for user\'s products only');
        } else if (role === 'renter') {
            query = { renterID: userId };
            console.log('Filtering for renter role - showing requests sent by user only');
        } else {
            query = { $or: [{ ownerID: userId }, { renterID: userId }] };
            console.log('No role specified - showing all requests for user (owner and renter)');
        }

        console.log('Final query:', JSON.stringify(query));
        
        const rentalRequests = await RentalRequest.find(query)
            .populate('productID', 'name price image timePeriod location ownerID')
            .populate('renterID', 'username email phone location personalPicture')
            .populate('ownerID', 'username email phone location personalPicture');
        
        console.log(`Found ${rentalRequests.length} rental requests`);
        
        const scheduledRentals = rentalRequests.filter(rental => rental.isScheduled);
        console.log('=== BACKEND SCHEDULED RENTALS DEBUG ===');
        console.log('Scheduled rentals found:', scheduledRentals.length);
        scheduledRentals.forEach((rental, index) => {
          console.log(`Scheduled rental ${index + 1}:`, {
            id: rental._id,
            status: rental.status,
            isScheduled: rental.isScheduled,
            scheduledStartDate: rental.scheduledStartDate,
            scheduledEndDate: rental.scheduledEndDate,
            productName: rental.productName,
            ownerID: rental.ownerID,
            renterID: rental.renterID,
            createdAt: rental.createdAt,
            updatedAt: rental.updatedAt
          });
        });
        
        // Debug: Check for all rentals with different statuses
        const statusCounts = {};
        rentalRequests.forEach(rental => {
          const status = rental.status;
          statusCounts[status] = (statusCounts[status] || 0) + 1;
        });
        console.log('=== RENTAL STATUS COUNTS ===');
        console.log('Status distribution:', statusCounts);
        res.status(200).json(rentalRequests);
    } catch (error) {
        console.error('Error in getAllRentalRequests:', error);
        res.status(500).json({ message: error.message });
    }
};

export const deleteRentalRequest = async (req, res) => {
    const { rentalRequestId } = req.params;
    const { renterID } = req.query; // Get renterID from query parameters for DELETE requests
    
    // Use renterID from query params if provided, otherwise fall back to JWT token
    const userId = renterID || req.ownerId || req.renterId || req.userId;
    
    console.log('=== DELETE RENTAL REQUEST DEBUG ===');
    console.log('Rental request ID:', rentalRequestId);
    console.log('Renter ID from body:', renterID);
    console.log('User ID from JWT:', req.ownerId || req.renterId || req.userId);
    console.log('Final user ID to be used:', userId);
    
    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId);
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }
        
        if (!userId) {
            console.log('ERROR: No user ID found in form data or JWT token');
            return res.status(403).json({ message: 'Authorization failed: user ID is required.' });
        }
        
        if (rentalRequest.renterID.toString() !== userId.toString()) {
            console.log('Authorization failed: Rental request renterID:', rentalRequest.renterID.toString(), 'User ID:', userId.toString());
            return res.status(403).json({ message: 'You can only cancel your own requests' });
        }
        // Allow renters to cancel their own pending or accepted scheduled requests
        if (rentalRequest.status !== 'pending' && !(rentalRequest.status === 'accepted' && rentalRequest.isScheduled)) {
            return res.status(400).json({ 
                message: `Cannot cancel ${rentalRequest.status} requests. Only pending requests and accepted scheduled requests can be canceled by renters.` 
            });
        }
        // Send notification to owner before deleting
        await createNotification(
            rentalRequest.ownerID, 
            `The scheduled rental request for "${rentalRequest.productName}" has been cancelled by the renter.`, 
            rentalRequest._id
        );
        
        await RentalRequest.findByIdAndDelete(rentalRequestId);
        
        res.status(200).json({ 
            message: 'Rental request canceled successfully' 
        });
        
    } catch (error) {
        console.error('Error deleting rental request:', error);
        res.status(500).json({ message: error.message });
    }
};

// Function for owners to cancel scheduled rental requests
export const cancelScheduledRentalRequest = async (req, res) => {
    console.log('=== CANCEL SCHEDULED RENTAL REQUEST ===');
    console.log('Params:', req.params);
    console.log('Body:', req.body);
    console.log('Owner ID:', req.ownerId);
    console.log('User ID:', req.userId);
    console.log('Renter ID:', req.renterId);
    
    const { rentalRequestId } = req.params;
    const { ownerID } = req.body;
    
    // Use ownerID from form data if provided, otherwise fall back to JWT token
    const finalOwnerId = ownerID || req.ownerId;
    
    console.log('Final ownerId to be used for authorization:', finalOwnerId);
    
    if (!finalOwnerId) {
        console.log('ERROR: No ownerID found in form data or JWT token');
        return res.status(403).json({ message: 'Authorization failed: ownerID is required.' });
    }
    
    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId);
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }
        
        // Check if the user is the owner of this rental request
        if (rentalRequest.ownerID.toString() !== finalOwnerId.toString()) {
            return res.status(403).json({ message: 'You can only cancel rental requests for your own products' });
        }
        
        // Check if it's a scheduled rental
        if (!rentalRequest.isScheduled) {
            return res.status(400).json({ message: 'Only scheduled rental requests can be cancelled by owners' });
        }
        
        // Check if the status allows cancellation
        if (rentalRequest.status === 'active' || rentalRequest.status === 'completed' || rentalRequest.status === 'cancelled' || rentalRequest.status === 'rejected') {
            return res.status(400).json({ message: 'Cannot cancel active, completed, cancelled, or rejected rental requests' });
        }
        
        // Update the status to cancelled
        console.log('Updating rental request status from', rentalRequest.status, 'to cancelled');
        rentalRequest.status = 'cancelled';
        await rentalRequest.save();
        console.log('Rental request status updated successfully');
        
        // Send notification to the renter
        await createNotification(
            rentalRequest.renterID, 
            `Your scheduled rental request for "${rentalRequest.productName}" has been cancelled by the owner.`, 
            rentalRequest._id
        );
        
        console.log('=== CANCELLATION SUCCESSFUL ===');
        console.log('Updated rental request:', rentalRequest);
        
        res.status(200).json({ 
            success: true,
            message: 'Scheduled rental request cancelled successfully',
            rentalRequest 
        });
        
    } catch (error) {
        console.error('Error cancelling scheduled rental request:', error);
        res.status(500).json({ message: error.message });
    }
};

export const checkCompletedRentals = async () => {
    try {
        const now = new Date();
        
        const completedRentals = await RentalRequest.find({
            status: 'active',
            endDate: { $lte: now },
            completionNotificationSent: false
        }).populate('ownerID', 'username email phone location personalPicture')
        .populate('renterID', 'username email phone location personalPicture')
        .populate('productID', 'name price image timePeriod location ownerID');

        for (const rental of completedRentals) {
            // Mark as completed
            rental.status = 'completed';
            rental.isCompleted = true;
            rental.completionNotificationSent = true;
            await rental.save();

            // Send notifications to both owner and renter
            const ownerMessage = `The rental period for "${rental.productName}" has been completed. Please update the product status.`;
            const renterMessage = `Your rental period for "${rental.productName}" has been completed. Please return the product.`;

            await createNotification(rental.ownerID._id, ownerMessage, rental._id);
            await createNotification(rental.renterID._id, renterMessage, rental._id);
        }

        console.log(`Checked ${completedRentals.length} completed rentals`);
        return completedRentals.length;
    } catch (error) {
        console.error('Error checking completed rentals:', error);
        return 0;
    }
};

// New function to activate scheduled rentals when their start date arrives
export const activateScheduledRentals = async () => {
    try {
        const now = new Date();
        
        // Find accepted scheduled rentals that should now be active
        const scheduledRentalsToActivate = await RentalRequest.find({
            status: 'accepted',
            isScheduled: true,
            scheduledStartDate: { $lte: now }
        }).populate('ownerID', 'username email phone location personalPicture')
        .populate('renterID', 'username email phone location personalPicture')
        .populate('productID', 'name price image timePeriod location ownerID');

        for (const rental of scheduledRentalsToActivate) {
            // Transition from accepted to active
            rental.status = 'active';
            
            // Set start and end dates for tracking
            rental.startDate = rental.scheduledStartDate;
            rental.endDate = rental.scheduledEndDate;
            rental.rentalDuration = rental.scheduledDuration;
            
            await rental.save();

            // Send notifications to both owner and renter
            const ownerMessage = `The scheduled rental for "${rental.productName}" has started. Rental period: ${rental.scheduledStartDate.toLocaleDateString()} to ${rental.scheduledEndDate.toLocaleDateString()}.`;
            const renterMessage = `Your scheduled rental for "${rental.productName}" has started! Rental period: ${rental.scheduledStartDate.toLocaleDateString()} to ${rental.scheduledEndDate.toLocaleDateString()}.`;

            await createNotification(rental.ownerID._id, ownerMessage, rental._id);
            await createNotification(rental.renterID._id, renterMessage, rental._id);
        }

        console.log(`Activated ${scheduledRentalsToActivate.length} scheduled rentals`);
        return scheduledRentalsToActivate.length;
    } catch (error) {
        console.error('Error activating scheduled rentals:', error);
        return 0;
    }
};

// Function to get rental statistics for a user
export const getRentalStats = async (req, res) => {
    const userId = req.userId;
    
    try {
        const stats = await RentalRequest.aggregate([
            {
                $match: {
                    $or: [{ ownerID: mongoose.Types.ObjectId(userId) }, { renterID: mongoose.Types.ObjectId(userId) }]
                }
            },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        const activeRentals = await RentalRequest.find({
            $or: [{ ownerID: userId }, { renterID: userId }],
            status: 'active'
        }).populate('productID', 'name price image timePeriod location ownerID').populate('productID.ownerID', 'username email phone location personalPicture');

        res.status(200).json({ stats, activeRentals });
    } catch (error) {
        console.error('Error getting rental stats:', error);
        res.status(500).json({ message: error.message });
    }
};

// Function to migrate existing rental requests to tracking format
export const migrateRentalRequests = async (req, res) => {
    try {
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

        for (const rental of acceptedRentals) {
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
            console.log(`Migrated rental ${rental._id} to active status`);
        }

        res.status(200).json({ 
            message: `Successfully migrated ${acceptedRentals.length} rental requests`,
            migratedCount: acceptedRentals.length
        });
    } catch (error) {
        console.error('Error migrating rental requests:', error);
        res.status(500).json({ message: error.message });
    }
};

// Function to fix existing rental requests that are missing tracking data
export const fixExistingRentalRequests = async (req, res) => {
    try {
        // Find rental requests that are accepted/active but missing tracking data
        const rentalRequests = await RentalRequest.find({
            status: { $in: ['accepted', 'active'] },
            $or: [
                { startDate: { $exists: false } },
                { endDate: { $exists: false } },
                { rentalDuration: { $exists: false } }
            ]
        }).populate('productID', 'name price image timePeriod location ownerID').populate('productID.ownerID', 'username email phone location personalPicture');

        let fixedCount = 0;
        for (const rental of rentalRequests) {
            // Get duration from product or use default
            let duration = 7; // Default duration
            if (rental.productID && rental.productID.timePeriod) {
                duration = parseInt(rental.productID.timePeriod);
            }

            // Set start and end dates
            const startDate = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + duration);

            rental.startDate = startDate;
            rental.endDate = endDate;
            rental.rentalDuration = duration;
            rental.status = 'active'; // Ensure status is active

            await rental.save();
            fixedCount++;
        }

        res.status(200).json({ 
            message: `Fixed ${fixedCount} rental requests`, 
            fixedCount 
        });
    } catch (error) {
        console.error('Error fixing rental requests:', error);
        res.status(500).json({ message: error.message });
    }
};

// Function for renters to submit payment receipt
export const submitPaymentReceipt = async (req, res) => {
    const { rentalRequestId } = req.params;
    const { paymentAmount, paymentMethod, paymentNotes } = req.body;
    const renterId = req.renterId || req.userId;

    console.log('=== SUBMIT PAYMENT RECEIPT DEBUG ===');
    console.log('Rental Request ID:', rentalRequestId);
    console.log('Renter ID:', renterId);
    console.log('Payment Amount:', paymentAmount);
    console.log('Payment Method:', paymentMethod);
    console.log('Files:', req.files);

    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId);
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }

        // Check if the user is the renter of this request
        if (rentalRequest.renterID.toString() !== renterId.toString()) {
            return res.status(403).json({ message: 'You can only submit payment for your own requests' });
        }

        // Check if the request is accepted (owner has accepted it)
        if (rentalRequest.status !== 'accepted') {
            return res.status(400).json({ message: 'Payment can only be submitted for accepted requests' });
        }

        // Check if payment receipt is provided
        if (!req.files || !req.files.paymentReceipt || req.files.paymentReceipt.length === 0) {
            return res.status(400).json({ message: 'Payment receipt image is required' });
        }

        const paymentReceiptFile = req.files.paymentReceipt[0];
        const paymentReceiptPath = paymentReceiptFile.filename;

        // Update rental request with payment information
        rentalRequest.paymentStatus = 'pending';
        rentalRequest.paymentReceipt = paymentReceiptPath;
        rentalRequest.paymentAmount = paymentAmount ? parseFloat(paymentAmount) : null;
        rentalRequest.paymentMethod = paymentMethod || 'Offline Payment';
        rentalRequest.paymentNotes = paymentNotes || '';

        await rentalRequest.save();

        // Send notification to owner about payment submission
        await createNotification(
            rentalRequest.ownerID,
            `Payment receipt has been submitted for rental request "${rentalRequest.productName}". Please review and confirm the payment.`,
            rentalRequest._id
        );

        res.status(200).json({ 
            message: 'Payment receipt submitted successfully. Waiting for owner confirmation.',
            rentalRequest 
        });

    } catch (error) {
        console.error('Error submitting payment receipt:', error);
        res.status(500).json({ message: error.message });
    }
};

// Function for owners to confirm payment
export const confirmPayment = async (req, res) => {
    const { rentalRequestId } = req.params;
    const { confirmed } = req.body; // true or false
    const ownerId = req.ownerId || req.userId;

    console.log('=== CONFIRM PAYMENT DEBUG ===');
    console.log('Rental Request ID:', rentalRequestId);
    console.log('Owner ID:', ownerId);
    console.log('Confirmed:', confirmed);

    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId);
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }

        // Check if the user is the owner of this request
        if (rentalRequest.ownerID.toString() !== ownerId.toString()) {
            return res.status(403).json({ message: 'You can only confirm payment for your own products' });
        }

        // Check if payment receipt has been submitted
        if (rentalRequest.paymentStatus !== 'pending') {
            return res.status(400).json({ message: 'No pending payment to confirm' });
        }

        if (confirmed) {
            // Confirm payment and activate rental
            rentalRequest.paymentStatus = 'confirmed';
            rentalRequest.paymentConfirmedBy = ownerId;
            rentalRequest.paymentConfirmedAt = new Date();
            rentalRequest.status = 'active';

            // Set rental dates if not already set
            if (!rentalRequest.startDate) {
                rentalRequest.startDate = new Date();
                const duration = rentalRequest.rentalDuration || rentalRequest.scheduledDuration || 7;
                const endDate = new Date();
                endDate.setDate(endDate.getDate() + duration);
                rentalRequest.endDate = endDate;
            }

            // Send notification to renter about payment confirmation
            await createNotification(
                rentalRequest.renterID,
                `Your payment has been confirmed for "${rentalRequest.productName}". The rental is now active!`,
                rentalRequest._id
            );

            res.status(200).json({ 
                message: 'Payment confirmed successfully. Rental is now active.',
                rentalRequest 
            });
        } else {
            // Reject payment
            rentalRequest.paymentStatus = 'rejected';
            rentalRequest.paymentConfirmedBy = ownerId;
            rentalRequest.paymentConfirmedAt = new Date();

            // Send notification to renter about payment rejection
            await createNotification(
                rentalRequest.renterID,
                `Your payment receipt for "${rentalRequest.productName}" was rejected. Please submit a valid payment receipt.`,
                rentalRequest._id
            );

            res.status(200).json({ 
                message: 'Payment rejected. Renter has been notified.',
                rentalRequest 
            });
        }

        await rentalRequest.save();

    } catch (error) {
        console.error('Error confirming payment:', error);
        res.status(500).json({ message: error.message });
    }
};

// Function to get payment receipt image
export const getPaymentReceipt = async (req, res) => {
    const { rentalRequestId } = req.params;
    const userId = req.userId;

    try {
        const rentalRequest = await RentalRequest.findById(rentalRequestId);
        if (!rentalRequest) {
            return res.status(404).json({ message: 'Rental request not found' });
        }

        // Check if user is either owner or renter
        const isOwner = rentalRequest.ownerID.toString() === userId.toString();
        const isRenter = rentalRequest.renterID.toString() === userId.toString();

        if (!isOwner && !isRenter) {
            return res.status(403).json({ message: 'You can only view payment receipts for your own requests' });
        }

        if (!rentalRequest.paymentReceipt) {
            return res.status(404).json({ message: 'Payment receipt not found' });
        }

        // Return the file path (frontend will construct the full URL)
        res.status(200).json({ 
            paymentReceipt: rentalRequest.paymentReceipt,
            paymentStatus: rentalRequest.paymentStatus,
            paymentAmount: rentalRequest.paymentAmount,
            paymentMethod: rentalRequest.paymentMethod,
            paymentNotes: rentalRequest.paymentNotes
        });

    } catch (error) {
        console.error('Error getting payment receipt:', error);
        res.status(500).json({ message: error.message });
    }
};