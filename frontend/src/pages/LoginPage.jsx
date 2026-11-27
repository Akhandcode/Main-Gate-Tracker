import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Footer } from '../components/Footer';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(username, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(demoUser, demoPass) {
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
  }

  return (
    <div className="app-shell">
      <div className="login-wrapper">
        <div className="login-card">
        <h1 className="page-title">Main Gate Tracker</h1>
        <p className="page-subtitle" style={{ marginBottom: '1.1rem' }}>
          Sign in with your guard or admin credentials
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              className="input"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. guard1 or admin"
              required
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <div className="form-field full" style={{ marginTop: '0.25rem' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </form>

        <div className="demo-box">
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            Demo Credentials (after running seed script):
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemoAccount('guard1', 'guard123')}
            >
              Fill Guard (guard1)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemoAccount('admin', 'admin123')}
            >
              Fill Admin (admin)
            </button>
            </div>
          </div>

          <p className="muted-text" style={{ marginTop: '1rem', marginBottom: 0, textAlign: 'center' }}>
            New guard? <Link to="/signup">Create Account</Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}
