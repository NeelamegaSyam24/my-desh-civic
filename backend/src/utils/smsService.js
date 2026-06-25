// Abstraction layer for sending SMS OTPs.
// Swap the inside of sendOtpSms() for your real provider (MSG91, Twilio, etc.)
// without touching any auth controller code.

const sendOtpSms = async (mobileNumber, otp) => {
  if (process.env.NODE_ENV !== 'production') {
    // In development, just log it so you can test without burning SMS credits.
    console.log(`[DEV ONLY] OTP for ${mobileNumber}: ${otp}`);
    return { success: true, dev: true };
  }

  // --- Real provider integration goes here ---
  // Example shape for MSG91 (uncomment and adapt once you have credentials):
  //
  // const response = await fetch('https://control.msg91.com/api/v5/otp', {
  //   method: 'POST',
  //   headers: {
  //     'authkey': process.env.MSG91_AUTH_KEY,
  //     'Content-Type': 'application/json',
  //   },
  //   body: JSON.stringify({
  //     template_id: process.env.MSG91_TEMPLATE_ID,
  //     mobile: `91${mobileNumber}`,
  //     otp,
  //   }),
  // });
  // const data = await response.json();
  // return { success: response.ok, raw: data };

  throw new Error('SMS provider not configured for production');
};

module.exports = { sendOtpSms };
