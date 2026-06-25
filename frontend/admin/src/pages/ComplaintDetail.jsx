import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getComplaintById, updateComplaintStatus } from '../api/complaints';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import './ComplaintDetail.css';

const STATUS_OPTIONS = [
  { value: 'under_review', label: 'Mark under review' },
  { value: 'in_progress', label: 'Mark in progress' },
  { value: 'resolved', label: 'Mark resolved' },
  { value: 'rejected', label: 'Reject complaint' },
];

export default function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedStatus, setSelectedStatus] = useState('');
  const [note, setNote] = useState('');
  const [proofFiles, setProofFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await getComplaintById(id);
      setComplaint(data.complaint);
    } catch (err) {
      setLoadError(
        err.response?.status === 403
          ? 'This complaint is not assigned to your department.'
          : 'Could not load this complaint.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleProofSelect = (e) => {
    setProofFiles(Array.from(e.target.files || []));
  };

  const handleSubmitStatus = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!selectedStatus) {
      setSubmitError('Choose a status to apply');
      return;
    }

    if (selectedStatus === 'resolved' && proofFiles.length === 0) {
      setSubmitError('Resolution proof photo is required to mark this complaint resolved');
      return;
    }

    setSubmitting(true);
    try {
      let resolutionProofUrls = [];

      if (selectedStatus === 'resolved' && proofFiles.length > 0) {
        // Upload proof photos to a dedicated endpoint first, then reference
        // the returned URLs in the status update. (Uses the same multer +
        // Cloudinary pipeline as complaint creation, mounted separately.)
        const formData = new FormData();
        proofFiles.forEach((f) => formData.append('media', f));
        const uploadRes = await api.post('/complaints/upload-proof', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        resolutionProofUrls = uploadRes.data.urls;
      }

      await updateComplaintStatus(id, {
        status: selectedStatus,
        note: note.trim(),
        resolutionProofUrls,
      });

      setSelectedStatus('');
      setNote('');
      setProofFiles([]);
      await load();
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Could not update status');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="detail-loading">Loading...</p>;
  if (loadError) return <p className="form-error detail-loading">{loadError}</p>;
  if (!complaint) return null;

  return (
    <div className="admin-detail-page">
      <button className="back-btn" onClick={() => navigate(-1)}>← Back to queue</button>

      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-top">
            <div>
              <h2>{complaint.title}</h2>
              <p className="detail-meta">
                {complaint.complaintCode} · Reported by {complaint.citizenId?.name || 'Citizen'}
              </p>
            </div>
            <StatusBadge status={complaint.status} />
          </div>

          <p className="detail-description">{complaint.description}</p>

          {complaint.mediaUrls?.length > 0 && (
            <>
              <h3 className="section-heading">Reported evidence</h3>
              <div className="media-grid">
                {complaint.mediaUrls.map((m, i) => (
                  m.type === 'video' ? (
                    <video key={i} src={m.url} controls className="media-item" />
                  ) : (
                    <img key={i} src={m.url} alt={`Evidence ${i + 1}`} className="media-item" />
                  )
                ))}
              </div>
            </>
          )}

          {complaint.location?.address && (
            <p className="detail-location">📍 {complaint.location.address}</p>
          )}

          <p className="upvote-line">{complaint.upvoteCount || 0} citizens confirmed this issue</p>

          <h3 className="section-heading">Status timeline</h3>
          <ol className="timeline">
            {[...(complaint.statusHistory || [])].reverse().map((entry, i) => (
              <li key={i} className="timeline-item">
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <div className="timeline-row">
                    <StatusBadge status={entry.status} />
                    <span className="timeline-date">
                      {new Date(entry.timestamp || entry.createdAt).toLocaleString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {entry.note && <p className="timeline-note">{entry.note}</p>}
                  <p className="timeline-actor">
                    {entry.changedBy?.role === 'citizen' ? 'Citizen' : entry.changedBy?.name || 'Official'}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          {complaint.resolutionProof?.length > 0 && (
            <>
              <h3 className="section-heading">Resolution proof</h3>
              <div className="media-grid">
                {complaint.resolutionProof.map((p, i) => (
                  <img key={i} src={p.url} alt={`Resolution proof ${i + 1}`} className="media-item" />
                ))}
              </div>
            </>
          )}
        </div>

        <form className="action-card" onSubmit={handleSubmitStatus}>
          <h3 className="section-heading" style={{ borderTop: 'none', paddingTop: 0 }}>Update status</h3>

          <label className="field-label">New status</label>
          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="action-select">
            <option value="">Choose an action</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <label className="field-label">Note (visible to citizen)</label>
          <textarea
            placeholder="e.g. Work order issued, repair scheduled within 5 days"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />

          {selectedStatus === 'resolved' && (
            <>
              <label className="field-label">Resolution proof photo (required)</label>
              <div className="upload-zone" onClick={() => fileInputRef.current?.click()}>
                <p>{proofFiles.length > 0 ? `${proofFiles.length} file(s) selected` : 'Tap to upload proof photo'}</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleProofSelect}
                style={{ display: 'none' }}
              />
            </>
          )}

          {submitError && <p className="form-error">{submitError}</p>}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Updating...' : 'Apply status update'}
          </button>
        </form>
      </div>
    </div>
  );
}
