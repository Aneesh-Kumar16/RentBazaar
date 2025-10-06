import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true, match: /^\+92[0-9]{10}$/ },
  password: { type: String, required: true },
  role: { type: String, enum: ['renter', 'owner', 'admin'], required: true },
  status: { type: String, enum: ['active', 'suspended', 'pending'], default: 'active' },
  suspensionReason: { type: String, default: null },
  suspendedAt: { type: Date, default: null },
  birthdate: { type: Date, required: true },
  personalPicture: { type: String, required: true },
  cnicPicture: { type: String, required: true },
  cnicNumber: { type: String, required: true, match: /^\d{13}$/ },
  location: { type: String, required: true },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  socialMedia: {
    facebook: { type: String, default: null },
    instagram: { type: String, default: null }
  },
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.pre('save', function(next) {
  const facebook = this.socialMedia?.facebook;
  const instagram = this.socialMedia?.instagram;
  
  console.log('Validation - socialMedia object:', this.socialMedia);
  console.log('Validation - facebook:', facebook);
  console.log('Validation - instagram:', instagram);
  
  if ((!facebook || facebook.trim() === '') && (!instagram || instagram.trim() === '')) {
    console.log('Validation failed - no social media links provided');
    return next(new Error('At least one social media link (Facebook or Instagram) is required'));
  }
  console.log('Validation passed');
  next();
});

export default mongoose.model('User', userSchema);
