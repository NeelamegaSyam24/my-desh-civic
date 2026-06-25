const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema(
  {
    mobileNumber: {
      type: String,
      required: true,
      index: true,
    },

    // Never store the plain OTP - only its bcrypt hash.
    // Even if the database is compromised, codes can't be read or reused.
    otpHash: {
      type: String,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    // Counts wrong-guess attempts against THIS otp document.
    // Lets us lock out after N wrong tries instead of relying only on expiry.
    attempts: {
      type: Number,
      default: 0,
    },

    verified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// MongoDB TTL index: documents auto-delete once expiresAt passes.
// This means expired OTPs are wiped from the database automatically,
// they don't just sit there as stale rows.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Otp', otpSchema);
