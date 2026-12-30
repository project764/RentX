const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  renterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lenderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  totalDays: { type: Number, required: true },
  pricePerDay: { type: Number, required: true },
  originalPricePerDay: { type: Number },
  negotiatedPrice: { type: Number },
  lenderMessage: { type: String },
  rentalFee: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  securityDeposit: { type: Number, required: true },
  totalAmountPaid: { type: Number, required: true },
  lateFeeAccrued: { type: Number, default: 0 },
  lateFeePerHour: { type: Number, default: 0 },
  bookingStatus: { 
    type: String, 
    required: true,
    enum: ['pending_payment', 'pending_approval', 'confirmed', 'active', 'completed', 'cancelled', 'disputed'],
    default: 'pending_payment'
  },
  depositStatus: { 
    type: String,
    enum: ['held', 'released', 'forfeited', 'admin_decision'],
    default: 'held'
  },
  returnStatus: { 
    type: String,
    enum: ['pending', 'returned', 'not_returned', 'disputed'],
    default: 'pending'
  },
  returnDeadline: { type: Date, required: true },
  disputeDeadline: { type: Date },
  paymentIntentId: { type: String },
  paymentOrderId: { type: String },
  paymentMethod: { type: String, enum: ['stripe', 'razorpay'] },
  paymentCapturedAt: { type: Date },
  rentalFeeReleasedAt: { type: Date },
  depositRefundedAt: { type: Date },
  depositForfeitedAt: { type: Date },
  pickupProof: {
    photos: [String],
    confirmedAt: Date,
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  returnProof: {
    photos: [String],
    confirmedAt: Date,
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  disputeRaisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  disputeRaisedAt: { type: Date },
  adminDecision: { type: String, enum: ['refund_renter', 'pay_lender', 'split', 'pending'] },
  adminDecisionAt: { type: Date },
  adminDecisionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
  adminNotes: { type: String },
  splitAmount: { type: Number },
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  cancelledAt: { type: Date },
  cancellationReason: { type: String },
  refundAmount: { type: Number },
  returnReminderSent: { type: Boolean, default: false }
}, { timestamps: true });

bookingSchema.index({ renterId: 1, bookingStatus: 1 });
bookingSchema.index({ lenderId: 1, bookingStatus: 1 });
bookingSchema.index({ listingId: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ depositStatus: 1, disputeDeadline: 1 });
bookingSchema.index({ returnDeadline: 1, returnStatus: 1 });
bookingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
