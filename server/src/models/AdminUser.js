const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  fullName: { type: String, required: true },
  role: { type: String, enum: ['super_admin', 'admin', 'support'], required: true },
  permissions: [{ 
    type: String,
    enum: [
      'view_disputes', 'resolve_disputes', 'view_users', 'suspend_users',
      'manage_listings', 'view_payments', 'process_refunds', 'generate_reports'
    ]
  }],
  isActive: { type: Boolean, default: true },
  lastLoginAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('AdminUser', adminSchema);
