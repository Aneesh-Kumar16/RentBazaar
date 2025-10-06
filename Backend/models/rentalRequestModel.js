import mongoose from 'mongoose';

const rentalRequestSchema = new mongoose.Schema({
  productID: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true }, 
  ownerID: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  renterID: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'active', 'completed', 'cancelled'], default: 'pending' },
  
  
  isScheduled: { type: Boolean, default: false },
  scheduledStartDate: { type: Date },
  scheduledEndDate: { type: Date },
  scheduledDuration: { type: Number }, 
  
  
  startDate: { type: Date },
  endDate: { type: Date },
  rentalDuration: { type: Number }, 
  
  // Payment confirmation fields
  paymentStatus: { type: String, enum: ['pending', 'confirmed', 'rejected'], default: 'pending' },
  paymentReceipt: { type: String }, 
  paymentAmount: { type: Number }, 
  paymentMethod: { type: String }, 
  paymentNotes: { type: String }, 
  paymentConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
  paymentConfirmedAt: { type: Date }, 
  
  isCompleted: { type: Boolean, default: false },
  completionNotificationSent: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model('RentalRequest', rentalRequestSchema);
