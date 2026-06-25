const express = require('express');
const { requestOtp, verifyOtp } = require('../controllers/authController');
const { otpLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// POST /api/auth/request-otp
// Send OTP to mobile number
router.post('/request-otp', otpLimiter, requestOtp);

// POST /api/auth/verify-otp
// Verify OTP and log in / register user
router.post('/verify-otp', verifyOtp);

module.exports = router;
