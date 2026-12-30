const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 30 },
  fullName: { type: String, required: true, trim: true },
  avatar: { type: String },
  bio: { type: String, maxlength: 500 },
  city: { type: String },
  state: { type: String },
  emailVerified: { type: Boolean, default: false },
  phoneVerified: { type: Boolean, default: false },
  idVerified: { type: Boolean, default: false },
  idType: { type: String, enum: ['aadhaar', 'pan', 'passport', 'driving_license'] },
  idDocumentUrl: { type: String },
  idVerifiedAt: { type: Date },
  trustScore: { type: Number, default: 5.0, min: 0, max: 10 },
  totalRentals: { type: Number, default: 0 },
  totalListings: { type: Number, default: 0 },
  disputesLost: { type: Number, default: 0 },
  disputesWon: { type: Number, default: 0 },
  responseRate: { type: Number, default: 100 },
  badges: [{ 
    type: String, 
    enum: ['verified_identity', 'top_lender', 'trusted_renter', 'new_member', 'superhost'] 
  }],
  status: { 
    type: String, 
    enum: ['active', 'suspended', 'banned', 'pending_verification'], 
    default: 'active' 
  },
  suspensionReason: { type: String },
  suspendedUntil: { type: Date },
  notificationPrefs: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: true },
    push: { type: Boolean, default: true }
  },
  stripeCustomerId: { type: String },
  razorpayCustomerId: { type: String },
  lastLoginAt: { type: Date }
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Indexes
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ trustScore: -1, status: 1 });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', userSchema);
