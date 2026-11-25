import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { GATE_CATEGORIES, formatDateTime, formatDuration } from '../utils/formatters';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function HistoryPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    status: 'All',
    category: 'All',
    from: getTodayDateString(),
    to: getTodayDateString(),
    q: '',
  });

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalEntriesToday: 0,
    currentlyInside: 0,
    exitedToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [exitingId, setExitingId] = useState(null);

  async function loadHistory(activeFilters = filters) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeFilters.status !== 'All') params.set('status', activeFilters.status);
      if (activeFilters.category !== 'All') params.set('category', activeFilters.category);
      if (activeFilters.from) params.set('from', activeFilters.from);
      if (activeFilters.to) params.set('to', activeFilters.to);
      if (activeFilters.q.trim()) params.set('q', activeFilters.q.trim());
      params.set('limit', '200');

      const [logsData, statsData] = await Promise.all([
        apiRequest(`/logs?${params.toString()}`),
        apiRequest('/logs/stats'),
      ]);

      setLogs(logsData.logs);
      setStats(statsData.stats);
    } catch (err) {
      setError(err.message || 'Failed to load gate history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory(filters);
  }, []);

  function handleSearchSubmit(event) {
    event.preventDefault();
    loadHistory(filters);
  }

  function handleResetFilters() {
    const reset = {
      status: 'All',
      category: 'All',
      from: '',
      to: '',
      q: '',
    };
    setFilters(reset);
    loadHistory(reset);
  }

  async function handleMarkExit(logId, visitorName) {
    setError('');
    setFeedback('');
    setExitingId(logId);
    try {
      await apiRequest(`/logs/${logId}/exit`, { method: 'PATCH' });
      setFeedback(`Marked exit for ${visitorName}.`);
      await loadHistory(filters);
    } catch (err) {
      setError(err.message || 'Failed to mark exit.');
    } finally {
      setExitingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gate History & Search</h1>
          <p className="page-subtitle">
            {user?.role === 'admin'
              ? 'Full audit log across entries, exits, and guard shifts'
              : 'Search and filter daily gate logs'}
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Entries Today</div>
          <div className="stat-value">{stats.totalEntriesToday}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Currently Inside</div>
          <div className="stat-value">{stats.currentlyInside}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Exited Today</div>
          <div className="stat-value">{stats.exitedToday}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <form onSubmit={handleSearchSubmit} className="filter-bar">
        <div className="filter-item-wide">
          <label className="form-label" htmlFor="search-q">
            Search Name, Phone, Vehicle, or Pass
          </label>
          <input
            id="search-q"
            type="search"
            className="input"
            value={filters.q}
            onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
            placeholder="Search logs..."
          />
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-status">
            Status
          </label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
          >
            <option value="All">All</option>
            <option value="Inside">Inside</option>
            <option value="Exited">Exited</option>
          </select>
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-category">
            Category
          </label>
          <select
            id="filter-category"
            className="select"
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
          >
            <option value="All">All</option>
            {GATE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-from">
            From Date
          </label>
          <input
            id="filter-from"
            type="date"
            className="input"
            value={filters.from}
            onChange={(e) => setFilters((prev) => ({ ...prev, from: e.target.value }))}
          />
        </div>

        <div className="filter-item">
          <label className="form-label" htmlFor="filter-to">
            To Date
          </label>
          <input
            id="filter-to"
            type="date"
            className="input"
            value={filters.to}
            onChange={(e) => setFilters((prev) => ({ ...prev, to: e.target.value }))}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            Apply
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
            All Dates
          </button>
        </div>
      </form>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Visitor / Phone</th>
                <th>Category</th>
                <th>Host & Purpose</th>
                <th>Vehicle / ID</th>
                <th>Entry Time</th>
                <th>Exit Time</th>
                <th>Duration</th>
                <th>Audit</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '1.5rem' }}>
                    Loading gate logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '1.5rem' }}>
                    No gate logs match your current filters.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <StatusBadge status={log.status} />
                    </td>
                    <td>
                      <div>
                        <strong>{log.visitorName}</strong>
                      </div>
                      <div className="muted-text">{log.phone}</div>
                      {log.passCode && (
                        <div className="mono muted-text">Pass: {log.passCode}</div>
                      )}
                    </td>
                    <td>{log.category}</td>
                    <td>
                      <div>
                        <strong>{log.hostDepartment}</strong>
                      </div>
                      <div className="muted-text">{log.purpose}</div>
                    </td>
                    <td>
                      <div className="mono">{log.vehicleNumber || '—'}</div>
                      {log.idNote && <div className="muted-text">{log.idNote}</div>}
                    </td>
                    <td>{formatDateTime(log.entryTime)}</td>
                    <td>{formatDateTime(log.exitTime)}</td>
                    <td className="mono">{formatDuration(log.entryTime, log.exitTime)}</td>
                    <td>
                      <div className="muted-text">
                        In: {log.loggedInBy?.name || '—'}
                      </div>
                      {log.loggedOutBy && (
                        <div className="muted-text">Out: {log.loggedOutBy.name}</div>
                      )}
                    </td>
                    <td>
                      {log.status === 'Inside' ? (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={exitingId === log._id}
                          onClick={() => handleMarkExit(log._id, log.visitorName)}
                        >
                          {exitingId === log._id ? 'Saving...' : 'Mark Exit'}
                        </button>
                      ) : (
                        <span className="muted-text">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
