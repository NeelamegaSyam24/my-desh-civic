import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNearbyComplaints, upvoteComplaint, removeUpvote } from '../api/complaints';
import { useGeolocation } from '../hooks/useGeolocation';
import StatusBadge from '../components/StatusBadge';
import './NearbyFeed.css';

export default function NearbyFeed() {
  const { coords, status: geoStatus, error: geoError, errorType: geoErrorType, locate } = useGeolocation();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingVoteId, setPendingVoteId] = useState(null);

  useEffect(() => {
    locate();
  }, [locate]);

  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const { data } = await getNearbyComplaints({ lat: coords.lat, lng: coords.lng, radiusKm: 5 });
        if (!cancelled) setComplaints(data.complaints);
      } catch (err) {
        if (!cancelled) setError('Could not load nearby issues.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [coords]);

  const handleUpvoteToggle = async (complaint) => {
    setPendingVoteId(complaint._id);
    try {
      if (complaint.hasUpvoted) {
        const { data } = await removeUpvote(complaint._id);
        setComplaints((prev) =>
          prev.map((c) => (c._id === complaint._id ? { ...c, upvoteCount: data.upvoteCount, hasUpvoted: false } : c))
        );
      } else {
        const { data } = await upvoteComplaint(complaint._id);
        setComplaints((prev) =>
          prev.map((c) => (c._id === complaint._id ? { ...c, upvoteCount: data.upvoteCount, hasUpvoted: true } : c))
        );
      }
    } catch (err) {
      // If it's a duplicate-vote conflict, just reflect that state rather than erroring loudly
      if (err.response?.status === 409) {
        setComplaints((prev) =>
          prev.map((c) => (c._id === complaint._id ? { ...c, hasUpvoted: true } : c))
        );
      }
    } finally {
      setPendingVoteId(null);
    }
  };

  return (
    <div className="nearby-page">
      <div className="nearby-header">
        <h2>Issues near you</h2>
        <p>Confirm issues you've noticed too — it helps departments prioritize.</p>
      </div>

      {geoStatus === 'error' && (
        <div className="nearby-empty-state">
          <p>{geoError}</p>
          <button className="btn-primary" style={{ width: 'auto', padding: '8px 16px' }} onClick={locate}>
            Try again
          </button>
        </div>
      )}

      {(geoStatus === 'locating' || loading) && <p className="nearby-loading">Finding issues near you...</p>}
      {error && <p className="form-error">{error}</p>}

      {!loading && geoStatus === 'success' && complaints.length === 0 && (
        <p className="nearby-loading">No reported issues within 5km right now.</p>
      )}

      <div className="nearby-list">
        {complaints.map((c) => (
          <div className="nearby-card" key={c._id}>
            <Link to={`/reports/${c._id}`} className="nearby-card-link">
              <div className="nearby-card-top">
                <p className="nearby-card-title">{c.title}</p>
                <StatusBadge status={c.status} />
              </div>
              <p className="nearby-card-meta">
                {c.complaintCode} · {c.location?.address || 'Location pinned'}
              </p>
            </Link>
            <button
              className={`upvote-btn ${c.hasUpvoted ? 'upvoted' : ''}`}
              onClick={() => handleUpvoteToggle(c)}
              disabled={pendingVoteId === c._id}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 5l7 7M12 5l-7 7M12 5v14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {c.upvoteCount || 0}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
