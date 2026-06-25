import api from './client';

export const requestOtp = (mobileNumber) =>
  api.post('/auth/request-otp', { mobileNumber });

export const verifyOtp = (mobileNumber, otp) =>
  api.post('/auth/verify-otp', { mobileNumber, otp });
