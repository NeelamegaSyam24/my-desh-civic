import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { requestOtp, verifyOtp } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const RESEND_SECONDS = 30;

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [step, setStep] = useState('mobile');
  const [mobileNumber, setMobileNumber] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const otpRefs = useRef([]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const validMobile = /^[6-9]\d{9}$/.test(mobileNumber);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!validMobile) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      await requestOtp(mobileNumber);
      setStep('otp');
      setResendIn(RESEND_SECONDS);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otpDigits];
    next[index] = value;
    setOtpDigits(next);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    const otp = otpDigits.join('');
    if (otp.length !== 6) {
      setError('Enter the complete 6-digit OTP');
      return;
    }
    setLoading(true);
    try {
      const { data } = await verifyOtp(mobileNumber, otp);

      // Role gate: this portal is for officials only. A citizen account
      // verifying successfully should never get past this screen.
      if (data.user.role !== 'admin' && data.user.role !== 'superadmin') {
        setError('This number is not registered as an official account. Contact your department administrator.');
        return;
      }

      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Incorrect OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0) return;
    setError('');
    try {
      await requestOtp(mobileNumber);
      setResendIn(RESEND_SECONDS);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend OTP');
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
            </svg>
          </div>
          <h1>My Desh Civic</h1>
          <p>Official portal · department dashboard</p>
        </div>

        <div className="login-body">
          {step === 'mobile' && (
            <form onSubmit={handleSendOtp}>
              <p className="login-step-title">Sign in with your registered mobile number</p>
              <p className="login-step-sub">
                Access is limited to verified department officials.
              </p>

              <label htmlFor="mobile" className="field-label">Mobile number</label>
              <div className="mobile-input-row">
                <span className="country-code">+91</span>
                <input
                  id="mobile"
                  type="tel"
                  inputMode="numeric"
                  placeholder="98765 43210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  autoFocus
                />
              </div>

              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="btn-primary" disabled={loading || !validMobile}>
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerify}>
              <p className="login-step-title">Enter the OTP sent to +91 {mobileNumber}</p>
              <p className="login-step-sub">
                <button type="button" className="link-btn" onClick={() => setStep('mobile')}>
                  Change number
                </button>
              </p>

              <label className="field-label">6-digit OTP</label>
              <div className="otp-input-row">
                {otpDigits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    className="otp-box"
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  />
                ))}
              </div>

              <p className="resend-text">
                {resendIn > 0 ? (
                  `Resend OTP in 00:${String(resendIn).padStart(2, '0')}`
                ) : (
                  <button type="button" className="link-btn" onClick={handleResend}>
                    Resend OTP
                  </button>
                )}
              </p>

              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify & sign in'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
