import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  reportedUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userType: {
    type: String,
    enum: ['renter', 'owner'],
    required: true
  },
  reason: {
    type: String,
    enum: [
      'fake_profile', 
      'inappropriate_behavior', 
      'spam_scam', 
      'harassment',
      'poor_communication',
      'payment_problems',
      'damage_claims',
      'safety_concerns',
      'fraudulent_listing',
      'no_show',
      'property_damage',
      'late_return',
      'other'
    ],
    required: true
  },
  description: {
    type: String,
    maxlength: 500
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  severity: {
    type: String,
    enum: ['minor', 'moderate', 'severe', 'critical'],
    default: 'moderate'
  },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
    default: 'pending'
  },
  adminNotes: {
    type: String,
    maxlength: 1000
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  reviewedAt: {
    type: Date
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});


reportSchema.index({ reportedUserId: 1, status: 1 });
reportSchema.index({ reporterId: 1 });
reportSchema.index({ timestamp: -1 });

reportSchema.index({ reportedUserId: 1, reporterId: 1, reason: 1 }, { unique: true });

const Report = mongoose.model('Report', reportSchema);

export default Report;
