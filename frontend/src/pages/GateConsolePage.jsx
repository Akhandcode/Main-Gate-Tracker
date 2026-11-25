import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { GATE_CATEGORIES, formatDuration, formatTimeOnly } from '../utils/formatters';

const INITIAL_FORM = {
  visitorName: '',
  phone: '',
  category: 'Visitor',
  hostDepartment: '',
  purpose: '',
  vehicleNumber: '',
  idNote: '',
  passCode: '',
};

export function GateConsolePage() {
  const location = useLocation();

  const [form, setForm] = useState(INITIAL_FORM);
  const [passInput, setPassInput] = useState('');
  const [passLookupResult, setPassLookupResult] = useState(null);
  const [passLookupLoading, setPassLookupLoading] = useState(false);

  const [insideLogs, setInsideLogs] = useState([]);
  const [stats, setStats] = useState({
    totalEntriesToday: 0,
    currentlyInside: 0,
    exitedToday: 0,
  });
  const [insideSearch, setInsideSearch] = useState('');

  const [loadingLogs, setLoadingLogs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [exitingId, setExitingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [, setClockTick] = useState(0);

  async function fetchConsoleData() {
    try {
      const [logsData, statsData] = await Promise.all([
        apiRequest('/logs?status=Inside&limit=200'),
        apiRequest('/logs/stats'),
      ]);
      setInsideLogs(logsData.logs);
      setStats(statsData.stats);
    } catch (err) {
      setError(err.message || 'Failed to load gate console data.');
    } finally {
      setLoadingLogs(false);
    }
  }

  useEffect(() => {
    fetchConsoleData();
    const timer = setInterval(() => {
      setClockTick((t) => t + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const prefillPass = location.state?.prefillPass;
    if (prefillPass) {
      applyPassToForm(prefillPass);
      setFeedback(`Loaded pass ${prefillPass.passCode} into the entry form.`);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  function applyPassToForm(pass) {
    setForm({
      visitorName: pass.visitorName || '',
      phone: pass.phone || '',
      category: pass.category || 'Visitor',
      hostDepartment: pass.hostDepartment || '',
      purpose: pass.purpose || '',
      vehicleNumber: pass.vehicleNumber || '',
      idNote: pass.idNote || '',
      passCode: pass.passCode || '',
    });
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handlePassLookup(event) {
    event.preventDefault();
    const code = passInput.trim();
    if (!code) return;

    setError('');
    setFeedback('');
    setPassLookupLoading(true);
    setPassLookupResult(null);

    try {
      const data = await apiRequest(`/passes/${encodeURIComponent(code)}`);
      setPassLookupResult(data);

      if (data.activeLog) {
        setFeedback(`Pass ${data.pass.passCode} is currently inside. You can mark exit below.`);
      } else if (data.isValidNow) {
        applyPassToForm(data.pass);
        setFeedback(`Pass ${data.pass.passCode} verified and pre-filled into the entry form.`);
      } else {
        setError(`Pass ${data.pass.passCode}: ${data.validationReason}`);
      }
    } catch (err) {
      setError(err.message || 'Pass lookup failed.');
    } finally {
      setPassLookupLoading(false);
    }
  }

  async function handleLogEntry(event) {
    event.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/logs', {
        method: 'POST',
        body: form,
      });
      setForm(INITIAL_FORM);
      setPassInput('');
      setPassLookupResult(null);
      setFeedback(`Entry logged for ${data.log.visitorName}.`);
      await fetchConsoleData();
    } catch (err) {
      setError(err.message || 'Could not log entry.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkExit(logId, visitorName) {
    setError('');
    setFeedback('');
    setExitingId(logId);

    try {
      await apiRequest(`/logs/${logId}/exit`, { method: 'PATCH' });
      setFeedback(`Marked exit for ${visitorName}.`);
      setPassLookupResult(null);
      await fetchConsoleData();
    } catch (err) {
      setError(err.message || 'Failed to mark exit.');
    } finally {
      setExitingId(null);
    }
  }

  const filteredInside = insideLogs.filter((log) => {
    const query = insideSearch.trim().toLowerCase();
    if (!query) return true;
    return (
      log.visitorName.toLowerCase().includes(query) ||
      log.phone.toLowerCase().includes(query) ||
      (log.vehicleNumber || '').toLowerCase().includes(query) ||
      (log.hostDepartment || '').toLowerCase().includes(query) ||
      (log.passCode || '').toLowerCase().includes(query)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gate Console</h1>
          <p className="page-subtitle">Log arrivals and check out visitors currently on site</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={fetchConsoleData}
          disabled={loadingLogs}
        >
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Currently Inside</div>
          <div className="stat-value">{stats.currentlyInside}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Entries Today</div>
          <div className="stat-value">{stats.totalEntriesToday}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Exited Today</div>
          <div className="stat-value">{stats.exitedToday}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="console-grid">
        {/* Left: Quick Log Entry */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Log Gate Entry</h2>
            {form.passCode && (
              <span className="badge badge-neutral mono">Pass: {form.passCode}</span>
            )}
          </div>

          <form onSubmit={handlePassLookup} className="pass-lookup-box">
            <input
              type="text"
              className="input"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Scan QR or enter pass code (e.g. PASS-1001)"
              aria-label="Pass code lookup"
            />
            <button
              type="submit"
              className="btn btn-secondary"
              disabled={passLookupLoading || !passInput.trim()}
            >
              {passLookupLoading ? 'Checking...' : 'Lookup'}
            </button>
          </form>

          {passLookupResult?.activeLog && (
            <div className="alert alert-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <strong>{passLookupResult.activeLog.visitorName}</strong> checked in at{' '}
                {formatTimeOnly(passLookupResult.activeLog.entryTime)}.
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={exitingId === passLookupResult.activeLog._id}
                onClick={() =>
                  handleMarkExit(
                    passLookupResult.activeLog._id,
                    passLookupResult.activeLog.visitorName
                  )
                }
              >
                Mark Exit Now
              </button>
            </div>
          )}

          <form onSubmit={handleLogEntry} className="form-grid">
            <div className="form-field full">
              <label className="form-label" htmlFor="visitorName">
                Visitor / Driver Name *
              </label>
              <input
                id="visitorName"
                className="input"
                type="text"
                value={form.visitorName}
                onChange={(e) => handleFieldChange('visitorName', e.target.value)}
                placeholder="Full name"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="phone">
                Phone Number *
              </label>
              <input
                id="phone"
                className="input"
                type="tel"
                value={form.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                placeholder="10-digit mobile"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="category">
                Category *
              </label>
              <select
                id="category"
                className="select"
                value={form.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
              >
                {GATE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="hostDepartment">
                Host / Department *
              </label>
              <input
                id="hostDepartment"
                className="input"
                type="text"
                value={form.hostDepartment}
                onChange={(e) => handleFieldChange('hostDepartment', e.target.value)}
                placeholder="e.g. Academic Block A, Admin Office, Dr. Rao"
                required
              />
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="purpose">
                Purpose of Visit *
              </label>
              <input
                id="purpose"
                className="input"
                type="text"
                value={form.purpose}
                onChange={(e) => handleFieldChange('purpose', e.target.value)}
                placeholder="e.g. Delivery, Maintenance, Parent Meeting"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="vehicleNumber">
                Vehicle Number (Optional)
              </label>
              <input
                id="vehicleNumber"
                className="input mono"
                type="text"
                value={form.vehicleNumber}
                onChange={(e) => handleFieldChange('vehicleNumber', e.target.value)}
                placeholder="e.g. DL-04-AB-1234"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="idNote">
                ID / Photo Note (Optional)
              </label>
              <input
                id="idNote"
                className="input"
                type="text"
                value={form.idNote}
                onChange={(e) => handleFieldChange('idNote', e.target.value)}
                placeholder="e.g. Aadhaar last 4, Badge #12"
              />
            </div>

            <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', gap: '0.5rem', marginTop: '0.25rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={submitting}
              >
                {submitting ? 'Logging Entry...' : 'Log Entry'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setForm(INITIAL_FORM);
                  setPassInput('');
                  setPassLookupResult(null);
                  setError('');
                  setFeedback('');
                }}
              >
                Clear
              </button>
            </div>
          </form>
        </section>

        {/* Right: Currently Inside */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              Currently Inside ({filteredInside.length})
            </h2>
            <input
              type="search"
              className="input"
              style={{ maxWidth: '260px', minHeight: '38px' }}
              value={insideSearch}
              onChange={(e) => setInsideSearch(e.target.value)}
              placeholder="Filter name, phone, vehicle..."
              aria-label="Filter currently inside"
            />
          </div>

          {loadingLogs ? (
            <div className="empty-state">Loading active gate entries...</div>
          ) : filteredInside.length === 0 ? (
            <div className="empty-state">
              {insideLogs.length === 0
                ? 'No visitors or vehicles are currently inside.'
                : 'No active entries match your filter.'}
            </div>
          ) : (
            <div className="active-list">
              {filteredInside.map((log) => (
                <div key={log._id} className="active-item">
                  <div className="active-item-main">
                    <div className="active-item-title">
                      <span>{log.visitorName}</span>
                      <StatusBadge status={log.status} />
                      <span className="badge badge-neutral">{log.category}</span>
                      {log.passCode && (
                        <span className="badge badge-neutral mono">{log.passCode}</span>
                      )}
                    </div>

                    <div className="active-item-meta">
                      Phone: <strong>{log.phone}</strong> &middot; Host:{' '}
                      <strong>{log.hostDepartment}</strong>
                      {log.vehicleNumber ? (
                        <>
                          {' '}
                          &middot; Vehicle: <strong className="mono">{log.vehicleNumber}</strong>
                        </>
                      ) : null}
                    </div>

                    <div className="active-item-meta">
                      Purpose: {log.purpose}
                      {log.idNote ? ` · ID: ${log.idNote}` : ''} · In at{' '}
                      {formatTimeOnly(log.entryTime)}
                    </div>
                  </div>

                  <div className="active-item-actions">
                    <span className="duration-pill" title="Elapsed time inside">
                      {formatDuration(log.entryTime)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={exitingId === log._id}
                      onClick={() => handleMarkExit(log._id, log.visitorName)}
                    >
                      {exitingId === log._id ? 'Updating...' : 'Mark Exit'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
