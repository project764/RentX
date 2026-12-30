const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    required: true,
    enum: [
      'booking_charge',
      'deposit_hold',
      'rental_fee_release',
      'deposit_refund',
      'deposit_forfeit',
      'late_fee_charge',
      'cancellation_refund',
      'dispute_resolution',
      'platform_fee',
    ]
  },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  platformFee: { type: Number, default: 0 },
  gateway: { type: String, enum: ['stripe', 'razorpay'] },
  gatewayTxnId: { type: String, unique: true, sparse: true },
  gatewayStatus: { type: String },
  status: { 
    type: String,
    enum: ['pending', 'processing', 'succeeded', 'failed', 'refunded'],
    default: 'pending' 
  },
  failureReason: { type: String },
  initiatedBy: { type: String, enum: ['system', 'admin', 'user'] },
  metadata: { type: Map, of: String },
  createdAt: { type: Date, default: Date.now },
  processedAt: { type: Date }
}, { timestamps: false });

paymentSchema.index({ bookingId: 1, type: 1 });
paymentSchema.index({ gatewayTxnId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ userId: 1, status: 1 });
paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
