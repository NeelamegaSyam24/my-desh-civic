const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { sendOtpSms } = require('../utils/smsService');
const { generateToken } = require('../utils/generateToken');
const { sendErrorResponse } = require('../utils/errorResponse');

const OTP_LENGTH = 6;
const OTP_TTL_MINUTES = 5;
const MAX_VERIFY_ATTEMPTS = 5;

const generateNumericOtp = () => {
  const min = 10 ** (OTP_LENGTH - 1);
  const max = 10 ** OTP_LENGTH - 1;
  return Math.floor(min + Math.random() * (max - min)).toString();
};

// POST /api/auth/request-otp
// Body: { mobileNumber }
const requestOtp = async (req, res) => {
  try {
    const { mobileNumber } = req.body;

    if (!/^[6-9]\d{9}$/.test(mobileNumber || '')) {
      return res.status(400).json({ message: 'Enter a valid 10-digit mobile number' });
    }

    // Remove any previous unexpired OTP for this number before issuing a new one,
    // so only one valid code can ever exist at a time.
    await Otp.deleteMany({ mobileNumber });

    const otp = generateNumericOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await Otp.create({ mobileNumber, otpHash, expiresAt });

    await sendOtpSms(mobileNumber, otp);

    return res.status(200).json({
      message: `OTP sent. Valid for ${OTP_TTL_MINUTES} minutes.`,
    });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not send OTP. Please try again.');
  }
};

// POST /api/auth/verify-otp
// Body: { mobileNumber, otp, name? }
const verifyOtp = async (req, res) => {
  try {
    const { mobileNumber, otp, name } = req.body;

    if (!/^[6-9]\d{9}$/.test(mobileNumber || '')) {
      return res.status(400).json({ message: 'Enter a valid 10-digit mobile number' });
    }

    if (!/^\d{6}$/.test(otp || '')) {
      return res.status(400).json({ message: 'Enter the 6-digit OTP' });
    }

    if (name && name.length > 100) {
      return res.status(400).json({ message: 'Name must be under 100 characters' });
    }

    const otpRecord = await Otp.findOne({ mobileNumber }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({ message: 'OTP expired or not requested. Please request a new one.' });
    }

    if (otpRecord.attempts >= MAX_VERIFY_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return res.status(429).json({ message: 'Too many incorrect attempts. Please request a new OTP.' });
    }

    const isMatch = await bcrypt.compare(otp, otpRecord.otpHash);

    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = MAX_VERIFY_ATTEMPTS - otpRecord.attempts;
      return res.status(400).json({ message: `Incorrect OTP. ${remaining} attempt(s) remaining.` });
    }

    // OTP correct - consume it immediately so it can never be reused.
    await Otp.deleteOne({ _id: otpRecord._id });

    let user = await User.findOne({ mobileNumber });

    if (!user) {
      user = await User.create({
        mobileNumber,
        name: name || '',
        role: 'citizen',
        isVerified: true,
      });
    } else {
      if (user.isBanned) {
        return res.status(403).json({ message: 'This account has been suspended.' });
      }
      user.isVerified = true;
      user.lastLoginAt = new Date();
      await user.save();
    }

    const token = generateToken(user);

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        mobileNumber: user.mobileNumber,
        name: user.name,
        role: user.role,
        department: user.department,
      },
    });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not verify OTP. Please try again.');
  }
};

module.exports = { requestOtp, verifyOtp };
