const rateLimit = require('express-rate-limit');

// Strict limit on OTP requests: 3 requests per phone number per 15 minutes.
// If someone is requesting OTPs that frequently, they're either testing
// or trying to overwhelm the SMS provider. Block them.
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // 3 requests per window
  keyGenerator: (req) => {
    return req.body.mobileNumber || req.ip;
  },
  message: 'Too many OTP requests. Please try again in 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'development', // Disable in dev for easier testing
});

module.exports = { otpLimiter };
