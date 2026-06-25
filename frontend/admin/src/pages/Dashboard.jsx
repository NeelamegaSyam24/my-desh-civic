import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDepartmentQueue } from '../api/complaints';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import './Dashboard.css';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'overdue', label: 'Overdue' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({ newToday: 0, inProgress: 0, overdue: 0, resolvedLast30Days: 0 });
  const [complaints, setComplaints] = useState([]);
  const [activeFilter, setActiveFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async (filter) => {
    setLoading(true);
    setError('');
    try {
      // "overdue" isn't a real status value in the schema - it's derived
      // from expectedResolutionDate. We ask for all open complaints and
      // filter client-side for that one case.
      const params = filter && filter !== 'overdue' ? { status: filter } : {};
      const { data } = await getDepartmentQueue(params);
      setStats(data.stats);

      let list = data.complaints;
      if (filter === 'overdue') {
        const now = Date.now();
        list = list.filter(
          (c) => !['resolved', 'rejected'].includes(c.status) && new Date(c.expectedResolutionDate).getTime() < now
        );
      }
      setComplaints(list);
    } catch (err) {
      setError('Could not load the complaint queue. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue(activeFilter);
  }, [activeFilter, loadQueue]);

  const isOverdue = (c) =>
    !['resolved', 'rejected'].includes(c.status) && new Date(c.expectedResolutionDate).getTime() < Date.now();

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>{user?.department?.name || 'Department'} queue</h1>
          <p>{user?.city || 'All zones'} · logged in as official</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <p className="stat-label">New today</p>
          <p className="stat-value">{stats.newToday}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">In progress</p>
          <p className="stat-value">{stats.inProgress}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Overdue</p>
          <p className="stat-value overdue">{stats.overdue}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Resolved (30d)</p>
          <p className="stat-value">{stats.resolvedLast30Days}</p>
        </div>
      </div>

      <div className="filter-row">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            className={`filter-chip ${activeFilter === f.value ? 'active' : ''} ${f.value === 'overdue' ? 'danger' : ''}`}
            onClick={() => setActiveFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <p className="dashboard-loading">Loading queue...</p>}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && complaints.length === 0 && (
        <p className="dashboard-loading">No complaints match this filter.</p>
      )}

      {!loading && complaints.length > 0 && (
        <table className="queue-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Issue</th>
              <th>Upvotes</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {complaints.map((c) => (
              <tr key={c._id} onClick={() => navigate(`/complaints/${c._id}`)}>
                <td className="code-cell">{c.complaintCode.split('-').pop()}</td>
                <td>{c.title}</td>
                <td>{c.upvoteCount || 0}</td>
                <td><StatusBadge status={isOverdue(c) ? 'overdue' : c.status} /></td>
                <td className="chevron-cell">›</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
