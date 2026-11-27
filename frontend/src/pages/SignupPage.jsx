import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Footer } from '../components/Footer';

export function SignupPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [badgeNumber, setBadgeNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, username, badgeNumber, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign up failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="login-wrapper">
        <div className="login-card">
          <h1 className="page-title">Create Guard Account</h1>
          <p className="page-subtitle" style={{ marginBottom: '1.1rem' }}>
            Register for Main Gate Tracker access
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-field full">
              <label className="form-label" htmlFor="signup-name">
                Full Name *
              </label>
              <input
                id="signup-name"
                className="input"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Suresh Yadav"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="signup-username">
                Username *
              </label>
              <input
                id="signup-username"
                className="input"
                type="text"
                autoComplete="username"
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. guard2"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="signup-badge">
                Badge No. (Optional)
              </label>
              <input
                id="signup-badge"
                className="input mono"
                type="text"
                value={badgeNumber}
                onChange={(e) => setBadgeNumber(e.target.value)}
                placeholder="e.g. GRD-105"
              />
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="signup-password">
                Password *
              </label>
              <input
                id="signup-password"
                className="input"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
              />
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="signup-confirm">
                Confirm Password *
              </label>
              <input
                id="signup-confirm"
                className="input"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </div>

            <div className="form-field full" style={{ marginTop: '0.25rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Sign Up'}
              </button>
            </div>
          </form>

          <p className="muted-text" style={{ marginTop: '1rem', marginBottom: 0, textAlign: 'center' }}>
            Already have an account? <Link to="/login">Sign In</Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}
