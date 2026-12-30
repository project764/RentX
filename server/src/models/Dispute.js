const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  raisedAgainst: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { 
    type: String, 
    required: true,
    enum: ['item_not_returned', 'item_damaged', 'item_not_as_described', 'renter_refused_return', 'other'] 
  },
  description: { type: String, required: true, maxlength: 2000 },
  renterEvidence: { 
    photos: [String], 
    description: String, 
    submittedAt: Date 
  },
  lenderEvidence: { 
    photos: [String], 
    description: String, 
    submittedAt: Date 
  },
  mutualResolutionDeadline: { type: Date },
  adminEscalatedAt: { type: Date },
  resolutionDeadline: { type: Date },
  status: { 
    type: String,
    enum: ['open', 'mutual_pending', 'admin_review', 'resolved', 'appealed'],
    default: 'open' 
  },
  resolution: { 
    type: String,
    enum: ['refund_renter', 'pay_lender', 'split', 'dismissed'] 
  },
  splitPercentRenter: { type: Number },
  resolutionNotes: { type: String },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
  resolvedAt: { type: Date },
  appealedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  appealedAt: { type: Date },
  appealReason: { type: String },
  appealResolvedAt: { type: Date }
}, { timestamps: true });

disputeSchema.index({ bookingId: 1 }, { unique: true });
disputeSchema.index({ status: 1, adminEscalatedAt: 1 });
disputeSchema.index({ raisedBy: 1, status: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
