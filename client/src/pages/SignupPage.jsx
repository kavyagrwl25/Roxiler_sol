import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { getHomePathForRole } from '../components/ProtectedRoute.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

export function SignupPage() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Sign up | StorePulse';
  }, []);

  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function validateSingle(field) {
    if (field === 'name') return validateName(form.name);
    if (field === 'email') return validateEmail(form.email);
    if (field === 'address') return validateAddress(form.address);
    if (field === 'password') return validatePassword(form.password);
    return '';
  }

  function handleBlur(field) {
    if (!form[field]) return;
    setErrors((prev) => ({ ...prev, [field]: validateSingle(field) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const nextErrors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
      password: validatePassword(form.password),
    };

    const filteredErrors = Object.fromEntries(
      Object.entries(nextErrors).filter(([, msg]) => Boolean(msg))
    );

    if (Object.keys(filteredErrors).length > 0) {
      setErrors(filteredErrors);
      const firstKey = ['name', 'email', 'address', 'password'].find((k) => filteredErrors[k]);
      document.getElementById(`signup-${firstKey}`)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await signup(form);
      navigate('/stores', { replace: true });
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
            <h1 className="page-title">Create your account</h1>
            <p className="page-subtitle">
              Sign up as a Normal User to browse and rate registered stores.
            </p>
          </div>

          {serverError && (
            <div role="alert" className="alert alert-error">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="signup-name"
              label="Full Name"
              hint={`Must be 20–60 characters (${form.name.trim().length}/60).`}
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              error={errors.name}
              autoComplete="name"
              minLength={20}
              maxLength={60}
              required
            />

            <FormField
              id="signup-email"
              label="Email Address"
              type="email"
              hint="Format: you@example.com"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              error={errors.email}
              autoComplete="email"
              required
            />

            <FormField
              id="signup-address"
              label="Address"
              type="textarea"
              hint={`Maximum 400 characters (${form.address.trim().length}/400).`}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              onBlur={() => handleBlur('address')}
              error={errors.address}
              autoComplete="street-address"
              maxLength={400}
              required
            />

            <FormField
              id="signup-password"
              label="Password"
              type="password"
              hint="8–16 characters, including at least 1 uppercase letter and 1 special character."
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              onBlur={() => handleBlur('password')}
              error={errors.password}
              autoComplete="new-password"
              minLength={8}
              maxLength={16}
              required
            />

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
