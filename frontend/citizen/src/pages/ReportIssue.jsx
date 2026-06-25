import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createComplaint } from '../api/complaints';
import { useGeolocation } from '../hooks/useGeolocation';
import './ReportIssue.css';

const CATEGORIES = [
  { value: 'pothole', label: 'Pothole / road damage' },
  { value: 'streetlight', label: 'Street light not working' },
  { value: 'drainage', label: 'Drainage blockage' },
  { value: 'sewage', label: 'Sewage overflow' },
  { value: 'garbage', label: 'Garbage not collected' },
  { value: 'water_supply', label: 'Water supply issue' },
  { value: 'other', label: 'Other' },
];

const MAX_FILES = 4;
const MAX_FILE_SIZE_MB = 25;

export default function ReportIssue() {
  const navigate = useNavigate();
  const { coords, status: geoStatus, error: geoError, errorType: geoErrorType, locate } = useGeolocation();
  const fileInputRef = useRef(null);

  const [category, setCategory] = useState(CATEGORIES[0].value);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedCode, setSubmittedCode] = useState(null);

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    setFileError('');

    if (files.length + selected.length > MAX_FILES) {
      setFileError(`You can attach up to ${MAX_FILES} files`);
      return;
    }

    const oversized = selected.find((f) => f.size > MAX_FILE_SIZE_MB * 1024 * 1024);
    if (oversized) {
      setFileError(`"${oversized.name}" is over ${MAX_FILE_SIZE_MB}MB`);
      return;
    }

    setFiles((prev) => [...prev, ...selected]);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!title.trim() || !description.trim()) {
      setSubmitError('Title and description are required');
      return;
    }

    if (!coords) {
      setSubmitError('Please detect or confirm your location before submitting');
      return;
    }

    const formData = new FormData();
    formData.append('category', category);
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('latitude', coords.lat);
    formData.append('longitude', coords.lng);
    formData.append('address', address.trim());
    files.forEach((file) => formData.append('media', file));

    setSubmitting(true);
    try {
      const { data } = await createComplaint(formData);
      setSubmittedCode(data.complaint.complaintCode);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Could not submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedCode) {
    return (
      <div className="report-page">
        <div className="report-card success-card">
          <div className="success-icon" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="#27500A" strokeWidth="1.5"/>
              <path d="M8 12.5L10.5 15L16 9" stroke="#27500A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h2>Report submitted</h2>
          <p className="tracking-code">{submittedCode}</p>
          <p className="success-sub">
            You'll receive SMS updates as your report moves through review. You can also track it anytime from "My reports."
          </p>
          <button className="btn-primary" onClick={() => navigate('/my-reports')}>
            View my reports
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="report-page">
      <form className="report-card" onSubmit={handleSubmit}>
        <h2 className="report-title">Report a civic issue</h2>

        <label className="field-label">Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="report-select">
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        <label className="field-label">Title</label>
        <input
          type="text"
          placeholder="e.g. Large pothole near bus stop"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
        />

        <label className="field-label">Description</label>
        <textarea
          placeholder="Describe the issue and how long it has existed"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={4}
        />

        <label className="field-label">Photo or video evidence (up to {MAX_FILES})</label>
        <div className="upload-zone" onClick={() => fileInputRef.current?.click()}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 16l4.5-6 3 3.5L15.5 8 20 16" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
            <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
          <p>Tap to capture or upload</p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
          multiple
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        {fileError && <p className="form-error">{fileError}</p>}
        {files.length > 0 && (
          <ul className="file-list">
            {files.map((f, i) => (
              <li key={i}>
                <span>{f.name}</span>
                <button type="button" onClick={() => removeFile(i)} aria-label={`Remove ${f.name}`}>×</button>
              </li>
            ))}
          </ul>
        )}

        <label className="field-label">Location</label>
        <div className="location-box" onClick={geoStatus !== 'locating' ? locate : null} style={{ cursor: geoStatus === 'locating' ? 'default' : 'pointer' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 21s7-7.2 7-12a7 7 0 10-14 0c0 4.8 7 12 7 12z" fill="#D85A30"/>
            <circle cx="12" cy="9" r="2.5" fill="white"/>
          </svg>
          {geoStatus === 'success' && coords && (
            <span className="location-text">✓ Location detected ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})</span>
          )}
          {geoStatus === 'idle' && <span className="location-text">Tap to detect your location</span>}
          {geoStatus === 'locating' && <span className="location-text">⏳ Detecting location...</span>}
          {geoStatus === 'error' && (
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '8px' }}>
              <span className="location-text error-text">{geoError}</span>
              <button 
                type="button" 
                onClick={(e) => { e.stopPropagation(); locate(); }}
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  backgroundColor: '#D85A30',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  alignSelf: 'flex-start'
                }}
              >
                Try Again
              </button>
            </div>
          )}
        </div>
        <input
          type="text"
          placeholder="Landmark or address (optional)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          style={{ marginTop: 8 }}
        />

        {submitError && <p className="form-error" style={{ marginTop: 14 }}>{submitError}</p>}

        <button type="submit" className="btn-primary" style={{ marginTop: 16 }} disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit report'}
        </button>
        <p className="report-footnote">You will receive a tracking ID and SMS updates</p>
      </form>
    </div>
  );
}
