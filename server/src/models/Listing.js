const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, minlength: 10, maxlength: 100 },
  description: { type: String, required: true, minlength: 30, maxlength: 2000 },
  category: { 
    type: String, 
    required: true,
    enum: ['cameras', 'electronics', 'tools', 'sports', 'vehicles', 'furniture', 'clothing', 'musical_instruments', 'other']
  },
  subcategory: { type: String },
  condition: { type: String, enum: ['new', 'like_new', 'good', 'fair'], required: true },
  pricePerDay: { type: Number, required: true, min: 1 },
  pricePerWeek: { type: Number },
  securityDeposit: { type: Number, required: true, min: 0 },
  lateFeePerHour: { type: Number, default: 0 },
  bookingMode: { type: String, enum: ['instant', 'request'], default: 'instant' },
  minRentalDays: { type: Number, default: 1 },
  maxRentalDays: { type: Number, default: 30 },
  cancellationPolicy: { type: String, enum: ['flexible', 'moderate', 'strict'], default: 'moderate' },
  images: [{ url: String, isPrimary: Boolean, uploadedAt: Date }],
  videoUrl: { type: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: [Number], // [longitude, latitude]
    address: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String }
  },
  blockedDates: [{ start: Date, end: Date }],
  availableFrom: { type: Date },
  availableTo: { type: Date },
  status: { 
    type: String,
    enum: ['active', 'inactive', 'under_review', 'rejected', 'deleted'],
    default: 'active'
  },
  moderationNote: { type: String },
  isFeatured: { type: Boolean, default: false },
  totalBookings: { type: Number, default: 0 },
  avgRating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  viewCount: { type: Number, default: 0 },
  favouriteCount: { type: Number, default: 0 }
}, { timestamps: true });

// CRITICAL: Geospatial index for $near queries
listingSchema.index({ location: '2dsphere' });
listingSchema.index({ ownerId: 1, status: 1 });
listingSchema.index({ category: 1, status: 1, pricePerDay: 1 });
listingSchema.index({ status: 1, isFeatured: 1 });
listingSchema.index({ title: 'text', description: 'text' });
listingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Listing', listingSchema);
