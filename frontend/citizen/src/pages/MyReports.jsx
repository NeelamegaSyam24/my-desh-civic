import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyComplaints } from '../api/complaints';
import StatusBadge from '../components/StatusBadge';
import './MyReports.css';

function daysUntil(dateStr) {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function MyReports() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await getMyComplaints();
        if (!cancelled) setComplaints(data.complaints);
      } catch (err) {
        if (!cancelled) setError('Could not load your reports. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const activeCount = complaints.filter((c) => !['resolved', 'rejected'].includes(c.status)).length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;

  return (
    <div className="reports-page">
      <div className="reports-header">
        <h2>My reports</h2>
        <p>{activeCount} active, {resolvedCount} resolved</p>
      </div>

      {loading && <p className="reports-empty">Loading your reports...</p>}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && complaints.length === 0 && (
        <div className="reports-empty-state">
          <p>You haven't submitted any reports yet.</p>
          <Link to="/report" className="btn-primary" style={{ display: 'inline-block', width: 'auto', padding: '10px 20px' }}>
            Report an issue
          </Link>
        </div>
      )}

      <div className="reports-list">
        {complaints.map((c) => {
          const remaining = c.expectedResolutionDate ? daysUntil(c.expectedResolutionDate) : null;
          const showCountdown = remaining !== null && remaining > 0 && !['resolved', 'rejected'].includes(c.status);
          const showOverdue = remaining !== null && remaining <= 0 && !['resolved', 'rejected'].includes(c.status);

          return (
            <Link to={`/reports/${c._id}`} key={c._id} className="report-row">
              <div className="report-row-top">
                <div>
                  <p className="report-row-title">{c.title}</p>
                  <p className="report-row-meta">
                    {c.complaintCode} · {c.assignedDepartment?.name || 'Unassigned'}
                  </p>
                </div>
                <StatusBadge status={showOverdue ? 'overdue' : c.status} />
              </div>

              <div className="report-row-bottom">
                <span className="upvote-note">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 5l7 7M12 5l-7 7M12 5v14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  {c.upvoteCount || 0} citizens confirmed this issue
                </span>
                {showCountdown && (
                  <span className="countdown-note">{remaining} day{remaining === 1 ? '' : 's'} left before auto-escalation</span>
                )}
                {showOverdue && (
                  <span className="countdown-note overdue">Past expected resolution date</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
