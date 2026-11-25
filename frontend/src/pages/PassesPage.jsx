import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { QrCodeImage } from '../components/QrCodeImage';
import { useAuth } from '../context/AuthContext';
import { GATE_CATEGORIES, formatDateTime } from '../utils/formatters';

function getDefaultExpiryLocal() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
  return tomorrow.toISOString().slice(0, 16);
}

export function PassesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [passes, setPasses] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPass, setSelectedPass] = useState(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [createForm, setCreateForm] = useState({
    visitorName: '',
    phone: '',
    category: 'Visitor',
    hostDepartment: '',
    purpose: '',
    vehicleNumber: '',
    idNote: '',
    passType: 'One-Time',
    passCode: '',
    validUntil: getDefaultExpiryLocal(),
  });
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  async function loadPasses(query = '') {
    setLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
      const data = await apiRequest(`/passes${qs}`);
      setPasses(data.passes);
    } catch (err) {
      setError(err.message || 'Failed to load passes.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPasses();
  }, []);

  async function handleLookup(event) {
    event.preventDefault();
    if (!lookupCode.trim()) return;

    setError('');
    setFeedback('');
    setLookupLoading(true);
    setLookupResult(null);

    try {
      const data = await apiRequest(`/passes/${encodeURIComponent(lookupCode.trim())}`);
      setLookupResult(data);
    } catch (err) {
      setError(err.message || 'Pass lookup failed.');
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleCheckOutFromLookup() {
    if (!lookupResult?.activeLog) return;
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/logs/${lookupResult.activeLog._id}/exit`, { method: 'PATCH' });
      setFeedback(`Checked out ${lookupResult.pass.visitorName} (${lookupResult.pass.passCode}).`);
      const refreshed = await apiRequest(
        `/passes/${encodeURIComponent(lookupResult.pass.passCode)}`
      );
      setLookupResult(refreshed);
    } catch (err) {
      setError(err.message || 'Could not mark exit.');
    }
  }

  async function handleCreatePass(event) {
    event.preventDefault();
    setError('');
    setFeedback('');
    setCreating(true);

    try {
      const data = await apiRequest('/passes', {
        method: 'POST',
        body: {
          ...createForm,
          validUntil: new Date(createForm.validUntil).toISOString(),
        },
      });
      setFeedback(`Created pass ${data.pass.passCode} for ${data.pass.visitorName}.`);
      setSelectedPass(data.pass);
      setCreateForm({
        visitorName: '',
        phone: '',
        category: 'Visitor',
        hostDepartment: '',
        purpose: '',
        vehicleNumber: '',
        idNote: '',
        passType: 'One-Time',
        passCode: '',
        validUntil: getDefaultExpiryLocal(),
      });
      await loadPasses(searchText);
    } catch (err) {
      setError(err.message || 'Failed to create pass.');
    } finally {
      setCreating(false);
    }
  }

  async function handleTogglePass(pass) {
    setError('');
    setFeedback('');
    try {
      const data = await apiRequest(`/passes/${pass._id}/toggle`, { method: 'PATCH' });
      setFeedback(
        `Pass ${data.pass.passCode} is now ${data.pass.isActive ? 'Active' : 'Inactive'}.`
      );
      if (selectedPass?._id === data.pass._id) {
        setSelectedPass(data.pass);
      }
      await loadPasses(searchText);
    } catch (err) {
      setError(err.message || 'Failed to update pass status.');
    }
  }

  function handlePrefillGateEntry(pass) {
    navigate('/', { state: { prefillPass: pass } });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Passes & QR Lookup</h1>
          <p className="page-subtitle">
            Verify pre-approved passes or issue QR codes for expected visitors
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {/* Pass Lookup Card */}
      <section className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-header">
          <h2 className="card-title">Scan or Lookup Pass Code</h2>
        </div>

        <form onSubmit={handleLookup} className="pass-lookup-box" style={{ marginBottom: 0 }}>
          <input
            type="text"
            className="input"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Enter pass code or QR token (e.g. PASS-1001 or GATEPASS:PASS-1001)"
          />
          <button type="submit" className="btn btn-primary" disabled={lookupLoading}>
            {lookupLoading ? 'Looking up...' : 'Verify Pass'}
          </button>
        </form>

        {lookupResult && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.9rem',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-muted)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1.05rem' }}>{lookupResult.pass.visitorName}</strong>
                <span className="badge badge-neutral mono">{lookupResult.pass.passCode}</span>
                <span
                  className={`badge ${
                    lookupResult.isValidNow ? 'badge-exited' : 'badge-inactive'
                  }`}
                >
                  {lookupResult.validationReason}
                </span>
              </div>
              <div className="active-item-meta">
                Phone: {lookupResult.pass.phone} &middot; Category: {lookupResult.pass.category} &middot;
                Type: {lookupResult.pass.passType}
              </div>
              <div className="active-item-meta">
                Host: {lookupResult.pass.hostDepartment} &middot; Purpose: {lookupResult.pass.purpose}
                {lookupResult.pass.vehicleNumber
                  ? ` · Vehicle: ${lookupResult.pass.vehicleNumber}`
                  : ''}
              </div>
              <div className="muted-text" style={{ marginTop: '0.25rem' }}>
                Valid until: {formatDateTime(lookupResult.pass.validUntil)} &middot; Used:{' '}
                {lookupResult.pass.usedCount} time(s)
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div className="qr-box">
                <QrCodeImage value={lookupResult.pass.qrToken} size={110} />
                <span className="mono muted-text" style={{ marginTop: '0.25rem' }}>
                  {lookupResult.pass.passCode}
                </span>
              </div>

              {lookupResult.activeLog ? (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleCheckOutFromLookup}
                >
                  Mark Exit Now
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={!lookupResult.isValidNow}
                  onClick={() => handlePrefillGateEntry(lookupResult.pass)}
                >
                  Pre-fill Gate Entry
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      <div className={isAdmin ? 'console-grid' : ''}>
        {/* Admin: Create Pass */}
        {isAdmin && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Issue New Pass</h2>
            </div>

            <form onSubmit={handleCreatePass} className="form-grid">
              <div className="form-field full">
                <label className="form-label" htmlFor="pass-visitor">
                  Visitor / Company Name *
                </label>
                <input
                  id="pass-visitor"
                  className="input"
                  type="text"
                  value={createForm.visitorName}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, visitorName: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="pass-phone">
                  Phone Number *
                </label>
                <input
                  id="pass-phone"
                  className="input"
                  type="tel"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, phone: e.target.value }))}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="pass-category">
                  Category *
                </label>
                <select
                  id="pass-category"
                  className="select"
                  value={createForm.category}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, category: e.target.value }))}
                >
                  {GATE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="pass-type">
                  Pass Type
                </label>
                <select
                  id="pass-type"
                  className="select"
                  value={createForm.passType}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, passType: e.target.value }))}
                >
                  <option value="One-Time">One-Time</option>
                  <option value="Recurring">Recurring</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="pass-code">
                  Custom Code (Optional)
                </label>
                <input
                  id="pass-code"
                  className="input mono"
                  type="text"
                  value={createForm.passCode}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, passCode: e.target.value }))}
                  placeholder="Auto e.g. PASS-4821"
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="pass-host">
                  Host / Department *
                </label>
                <input
                  id="pass-host"
                  className="input"
                  type="text"
                  value={createForm.hostDepartment}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, hostDepartment: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="pass-purpose">
                  Purpose *
                </label>
                <input
                  id="pass-purpose"
                  className="input"
                  type="text"
                  value={createForm.purpose}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, purpose: e.target.value }))}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="pass-vehicle">
                  Vehicle Number
                </label>
                <input
                  id="pass-vehicle"
                  className="input mono"
                  type="text"
                  value={createForm.vehicleNumber}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, vehicleNumber: e.target.value }))
                  }
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="pass-expiry">
                  Valid Until *
                </label>
                <input
                  id="pass-expiry"
                  className="input"
                  type="datetime-local"
                  value={createForm.validUntil}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, validUntil: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="form-field full">
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Generating Pass...' : 'Create Pass & QR'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Passes Directory + Selected QR */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Expected & Recurring Passes</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadPasses(searchText);
              }}
              style={{ display: 'flex', gap: '0.4rem' }}
            >
              <input
                type="search"
                className="input"
                style={{ minHeight: '38px', maxWidth: '220px' }}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search passes..."
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                Search
              </button>
            </form>
          </div>

          {selectedPass && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.85rem',
                border: '1px solid var(--border-strong)',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-muted)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div>
                <div className="muted-text">Selected Pass QR</div>
                <strong style={{ fontSize: '1.1rem' }}>{selectedPass.visitorName}</strong>
                <div className="mono" style={{ marginTop: '0.2rem' }}>
                  Code: {selectedPass.passCode} &middot; Token: {selectedPass.qrToken}
                </div>
                <div className="muted-text" style={{ marginTop: '0.2rem' }}>
                  Host: {selectedPass.hostDepartment} &middot; Expires:{' '}
                  {formatDateTime(selectedPass.validUntil)}
                </div>
                <div style={{ marginTop: '0.6rem', display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => handlePrefillGateEntry(selectedPass)}
                  >
                    Use at Gate Console
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedPass(null)}
                  >
                    Close QR
                  </button>
                </div>
              </div>
              <div className="qr-box">
                <QrCodeImage value={selectedPass.qrToken} size={136} />
              </div>
            </div>
          )}

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Pass Code</th>
                  <th>Visitor</th>
                  <th>Type</th>
                  <th>Host / Purpose</th>
                  <th>Valid Until</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem' }}>
                      Loading passes...
                    </td>
                  </tr>
                ) : passes.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem' }}>
                      No passes found.
                    </td>
                  </tr>
                ) : (
                  passes.map((pass) => {
                    const expired = new Date(pass.validUntil) < new Date();
                    return (
                      <tr key={pass._id}>
                        <td className="mono">
                          <strong>{pass.passCode}</strong>
                        </td>
                        <td>
                          <div>
                            <strong>{pass.visitorName}</strong>
                          </div>
                          <div className="muted-text">{pass.phone}</div>
                        </td>
                        <td>
                          <div>{pass.passType}</div>
                          <div className="muted-text">Used: {pass.usedCount}</div>
                        </td>
                        <td>
                          <div>{pass.hostDepartment}</div>
                          <div className="muted-text">{pass.purpose}</div>
                        </td>
                        <td>{formatDateTime(pass.validUntil)}</td>
                        <td>
                          {!pass.isActive ? (
                            <span className="badge badge-inactive">Revoked</span>
                          ) : expired ? (
                            <span className="badge badge-inactive">Expired</span>
                          ) : (
                            <span className="badge badge-exited">Active</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedPass(pass)}
                            >
                              QR
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={!pass.isActive || expired}
                              onClick={() => handlePrefillGateEntry(pass)}
                            >
                              Check In
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleTogglePass(pass)}
                              >
                                {pass.isActive ? 'Revoke' : 'Activate'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
