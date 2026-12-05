import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { getHomePathForRole } from '../components/ProtectedRoute.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail } from '../utils/validators.js';

const DEMO_ACCOUNTS = [
  { label: 'Admin Demo', email: 'admin@storeratings.com', password: 'Admin@1234' },
  { label: 'Store Owner Demo', email: 'owner.roastery@storeratings.com', password: 'Owner@1234' },
  { label: 'Normal User Demo', email: 'priya.user@storeratings.com', password: 'User@12345' },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Log in | StorePulse';
  }, []);

  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  function fillDemo(account) {
    setEmail(account.email);
    setPassword(account.password);
    setErrors({});
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const nextErrors = {};
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;
    if (!password) nextErrors.password = 'Password is required.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstId = nextErrors.email ? 'login-email' : 'login-password';
      document.getElementById(firstId)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = await login({ email, password });
      navigate(getHomePathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setServerError(err.message);
      if (err.errors) setErrors(err.errors);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-wrapper">
        <div className="card auth-card">
          <div style={{ marginBottom: '1.25rem' }}>
            <h1 className="page-title">Sign in to StorePulse</h1>
            <p className="page-subtitle">
              One login for System Administrators, Store Owners, and Members.
            </p>
          </div>

          {serverError && (
            <div role="alert" className="alert alert-error">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="login-email"
              label="Email Address"
              type="email"
              hint="Format: you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: '' }));
              }}
              onBlur={() => {
                if (email) {
                  setErrors((p) => ({ ...p, email: validateEmail(email) }));
                }
              }}
              error={errors.email}
              autoComplete="email"
              required
            />

            <FormField
              id="login-password"
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              error={errors.password}
              autoComplete="current-password"
              required
            />

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-footer">
            New here? <Link to="/signup">Create a normal user account</Link>
          </div>
        </div>

        <aside className="demo-box" aria-label="Demo accounts">
          <div className="demo-title">Quick Demo Login Fill</div>
          <div className="demo-buttons">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.label}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo(acct)}
              >
                {acct.label}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
