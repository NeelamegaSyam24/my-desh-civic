const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'],
    },

    name: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },

    role: {
      type: String,
      enum: ['citizen', 'admin', 'superadmin'],
      default: 'citizen',
    },

    // Reserved for future UIDAI-verified Aadhaar integration.
    // Never store a raw Aadhaar number — only a verified reference/hash
    // returned by a licensed eKYC provider, once that integration exists.
    aadharVerified: {
      type: Boolean,
      default: false,
    },
    aadharRef: {
      type: String,
      default: null,
      select: false,
    },

    // Only relevant when role is 'admin'
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },

    ward: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    banReason: {
      type: String,
      default: '',
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// (mobileNumber index is created automatically by `unique: true` above)

// Admins must belong to a department - enforce at the application layer
userSchema.pre('save', function (next) {
  if (this.role === 'admin' && !this.department) {
    return next(new Error('Admin users must be assigned a department'));
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
