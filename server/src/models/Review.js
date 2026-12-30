const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  revieweeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { 
    type: String,
    enum: ['renter_reviews_lender', 'lender_reviews_renter'], 
    required: true 
  },
  overallRating: { type: Number, required: true, min: 1, max: 5 },
  communicationRating: { type: Number, min: 1, max: 5 },
  accuracyRating: { type: Number, min: 1, max: 5 },
  conditionRating: { type: Number, min: 1, max: 5 },
  valueRating: { type: Number, min: 1, max: 5 },
  reviewText: { type: String, maxlength: 1000 },
  isPublic: { type: Boolean, default: true },
  status: { 
    type: String,
    enum: ['pending', 'approved', 'rejected', 'flagged'], 
    default: 'approved' 
  },
  flagReason: { type: String }
}, { timestamps: true });

reviewSchema.index({ revieweeId: 1, isPublic: 1, status: 1 });
reviewSchema.index({ listingId: 1, overallRating: -1 });
reviewSchema.index({ bookingId: 1, role: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
