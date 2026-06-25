import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { requestOtp, verifyOtp } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const RESEND_SECONDS = 30;

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [step, setStep] = useState('mobile'); // 'mobile' | 'otp'
  const [mobileNumber, setMobileNumber] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [name, setName] = useState('');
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
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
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
      const { data } = await verifyOtp(mobileNumber, otp, name);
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
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L4 6V11C4 16 7.5 19.5 12 21C16.5 19.5 20 16 20 11V6L12 2Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
              <path d="M9 12L11 14L15 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h1>My Desh Civic</h1>
          <p>Report issues. Track resolution.</p>
        </div>

        <div className="login-body">
          {step === 'mobile' && (
            <form onSubmit={handleSendOtp}>
              <p className="login-step-title">Verify your mobile number</p>
              <p className="login-step-sub">
                One account per number. No duplicate accounts, no fake reports.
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

              <label className="field-label">Your name (optional, first time only)</label>
              <input
                type="text"
                placeholder="e.g. Priya Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ marginBottom: 14, width: '100%' }}
              />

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
                {loading ? 'Verifying...' : 'Verify & continue'}
              </button>
            </form>
          )}

          <div className="privacy-note">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M8 11V7a4 4 0 018 0v4" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
            <span>Your number is used only for verification and status alerts</span>
          </div>
        </div>
      </div>
    </div>
  );
}
