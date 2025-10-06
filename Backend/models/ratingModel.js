import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema({
  rentalRequestId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'RentalRequest', 
    required: true 
  },
  productId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Product', 
    required: true 
  },
  productName: { 
    type: String, 
    required: true 
  },
  reviewerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  reviewedUserId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  rating: { 
    type: Number, 
    required: true, 
    min: 1, 
    max: 5 
  },
  review: { 
    type: String, 
    maxlength: 500 
  },
  reviewType: { 
    type: String, 
    enum: ['owner_to_renter', 'renter_to_owner'], 
    required: true 
  },
  isSubmitted: { 
    type: Boolean, 
    default: false 
  },
  submittedAt: { 
    type: Date 
  }
}, { 
  timestamps: true 
});

ratingSchema.index({ rentalRequestId: 1, reviewerId: 1 }, { unique: true });

export default mongoose.model('Rating', ratingSchema);
