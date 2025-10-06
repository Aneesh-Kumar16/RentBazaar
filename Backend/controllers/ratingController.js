import Rating from '../models/ratingModel.js';
import RentalRequest from '../models/rentalRequestModel.js';
import User from '../models/User.js';

export const submitRating = async (req, res) => {
  try {
    const { rentalRequestId, rating, review } = req.body;
    const reviewerId = req.user.id;

    const rentalRequest = await RentalRequest.findById(rentalRequestId);
    if (!rentalRequest) {
      return res.status(404).json({ message: 'Rental request not found' });
    }

    if (rentalRequest.status !== 'completed') {
      return res.status(400).json({ message: 'Can only rate completed rentals' });
    }

    let reviewType, reviewedUserId;
    if (rentalRequest.ownerID.toString() === reviewerId) {
      reviewType = 'owner_to_renter';
      reviewedUserId = rentalRequest.renterID;
    } else if (rentalRequest.renterID.toString() === reviewerId) {
      reviewType = 'renter_to_owner';
      reviewedUserId = rentalRequest.ownerID;
    } else {
      return res.status(403).json({ message: 'You can only rate rentals you participated in' });
    }

    // Check if rating already exists
    let existingRating = await Rating.findOne({
      rentalRequestId,
      reviewerId
    });

    if (existingRating) {
      // Update existing rating
      existingRating.rating = rating;
      existingRating.review = review;
      existingRating.isSubmitted = true;
      existingRating.submittedAt = new Date();
      // Update product name if it's missing (for existing ratings)
      if (!existingRating.productName) {
        existingRating.productName = rentalRequest.productName;
      }
      await existingRating.save();
    } else {
      // Create new rating
      existingRating = new Rating({
        rentalRequestId,
        productId: rentalRequest.productID,
        productName: rentalRequest.productName,
        reviewerId,
        reviewedUserId,
        rating,
        review,
        reviewType,
        isSubmitted: true,
        submittedAt: new Date()
      });
      await existingRating.save();
    }

    // Update user's average rating
    await updateUserAverageRating(reviewedUserId);

    res.status(200).json({
      message: 'Rating submitted successfully',
      rating: existingRating
    });

  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get ratings for a user
export const getUserRatings = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const ratings = await Rating.find({ 
      reviewedUserId: userId,
      isSubmitted: true 
    }).populate('reviewerId', 'username');

    res.status(200).json(ratings);
  } catch (error) {
    console.error('Error fetching user ratings:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get pending ratings for a user (rentals they can rate)
export const getPendingRatings = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find completed rentals where user hasn't submitted a rating
    const completedRentals = await RentalRequest.find({
      $or: [
        { ownerID: userId },
        { renterID: userId }
      ],
      status: 'completed'
    });

    const pendingRatings = [];
    
    for (const rental of completedRentals) {
      const existingRating = await Rating.findOne({
        rentalRequestId: rental._id,
        reviewerId: userId
      });

      if (!existingRating) {
        // Get the other user's information
        const otherUserId = rental.ownerID.toString() === userId ? rental.renterID : rental.ownerID;
        const otherUser = await User.findById(otherUserId);
        
        pendingRatings.push({
          rentalRequestId: rental._id,
          productName: rental.productName,
          productId: rental.productID,
          otherUserId: otherUserId,
          otherUserName: otherUser ? otherUser.username : (rental.ownerID.toString() === userId ? 'Renter' : 'Owner'),
          reviewType: rental.ownerID.toString() === userId ? 'owner_to_renter' : 'renter_to_owner',
          startDate: rental.startDate || rental.scheduledStartDate,
          endDate: rental.endDate || rental.scheduledEndDate
        });
      }
    }

    res.status(200).json(pendingRatings);
  } catch (error) {
    console.error('Error fetching pending ratings:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Helper function to update user's average rating
const updateUserAverageRating = async (userId) => {
  try {
    const ratings = await Rating.find({ 
      reviewedUserId: userId,
      isSubmitted: true 
    });

    if (ratings.length > 0) {
      const totalRating = ratings.reduce((sum, rating) => sum + rating.rating, 0);
      const averageRating = totalRating / ratings.length;

      await User.findByIdAndUpdate(userId, {
        averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal place
        totalRatings: ratings.length
      });
    }
  } catch (error) {
    console.error('Error updating user average rating:', error);
  }
};
