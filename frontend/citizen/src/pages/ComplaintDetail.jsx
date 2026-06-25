import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getComplaintById, upvoteComplaint, removeUpvote } from '../api/complaints';
import StatusBadge from '../components/StatusBadge';
import './ComplaintDetail.css';

export default function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await getComplaintById(id);
        if (!cancelled) setComplaint(data.complaint);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.status === 403
              ? 'You do not have access to this complaint.'
              : 'Could not load this complaint.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleUpvote = async () => {
    setVoting(true);
    try {
      const { data } = await (complaint.hasUpvoted ? removeUpvote(id) : upvoteComplaint(id));
      setComplaint((prev) => ({ ...prev, upvoteCount: data.upvoteCount, hasUpvoted: !prev.hasUpvoted }));
    } catch (err) {
      // no-op; button state stays as-is on failure
    } finally {
      setVoting(false);
    }
  };

  if (loading) return <p className="detail-loading">Loading...</p>;
  if (error) return <p className="form-error detail-loading">{error}</p>;
  if (!complaint) return null;

  return (
    <div className="detail-page">
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>

      <div className="detail-card">
        <div className="detail-top">
          <div>
            <h2>{complaint.title}</h2>
            <p className="detail-meta">
              {complaint.complaintCode} · {complaint.assignedDepartment?.name || 'Unassigned'}
            </p>
          </div>
          <StatusBadge status={complaint.status} />
        </div>

        <p className="detail-description">{complaint.description}</p>

        {complaint.mediaUrls?.length > 0 && (
          <div className="media-grid">
            {complaint.mediaUrls.map((m, i) => (
              m.type === 'video' ? (
                <video key={i} src={m.url} controls className="media-item" />
              ) : (
                <img key={i} src={m.url} alt={`Evidence ${i + 1}`} className="media-item" />
              )
            ))}
          </div>
        )}

        {complaint.location?.address && (
          <p className="detail-location">📍 {complaint.location.address}</p>
        )}

        {!complaint.isOwnComplaint && (
          <button className={`upvote-btn detail-upvote ${complaint.hasUpvoted ? 'upvoted' : ''}`} onClick={handleUpvote} disabled={voting}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 5l7 7M12 5l-7 7M12 5v14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {complaint.upvoteCount || 0} citizens confirmed this
          </button>
        )}
        {complaint.isOwnComplaint && (
          <p className="own-complaint-note">
            {complaint.upvoteCount || 0} citizens have confirmed this issue
          </p>
        )}

        <h3 className="timeline-heading">Status timeline</h3>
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
                {entry.changedBy?.role && (
                  <p className="timeline-actor">
                    {entry.changedBy.role === 'citizen' ? 'You' : entry.changedBy.name || 'Department official'}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>

        {complaint.resolutionProof?.length > 0 && (
          <>
            <h3 className="timeline-heading">Resolution proof</h3>
            <div className="media-grid">
              {complaint.resolutionProof.map((p, i) => (
                <img key={i} src={p.url} alt={`Resolution proof ${i + 1}`} className="media-item" />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
