import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { validatePassword } from '../utils/validators.js';
import { FormField } from './FormField.jsx';
import { ModalDialog } from './ModalDialog.jsx';

export function PasswordModal({ open, onClose }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [statusError, setStatusError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrentPassword('');
      setNewPassword('');
      setErrors({});
      setStatusError('');
      setSuccessMessage('');
    }
  }, [open]);

  function handleNewPasswordBlur() {
    if (!newPassword) return;
    setErrors((prev) => ({
      ...prev,
      newPassword: validatePassword(newPassword, 'New password'),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatusError('');
    setSuccessMessage('');

    const nextErrors = {};
    if (!currentPassword) {
      nextErrors.currentPassword = 'Current password is required.';
    }
    const newPwErr = validatePassword(newPassword, 'New password');
    if (newPwErr) {
      nextErrors.newPassword = newPwErr;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstId = nextErrors.currentPassword ? 'current-password' : 'new-password';
      document.getElementById(firstId)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiRequest('/auth/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setSuccessMessage(data.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setErrors({});
    } catch (err) {
      setStatusError(err.message);
      if (err.errors) setErrors(err.errors);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Update Password"
      titleId="update-password-title"
    >
      {statusError && (
        <div role="alert" className="alert alert-error">
          {statusError}
        </div>
      )}
      {successMessage && (
        <div role="status" className="alert alert-success">
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="current-password"
          label="Current Password"
          type="password"
          value={currentPassword}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            if (errors.currentPassword) setErrors((p) => ({ ...p, currentPassword: '' }));
          }}
          error={errors.currentPassword}
          autoComplete="current-password"
          required
        />

        <FormField
          id="new-password"
          label="New Password"
          type="password"
          hint="8–16 characters, with at least one uppercase letter and one special character."
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (errors.newPassword) setErrors((p) => ({ ...p, newPassword: '' }));
          }}
          onBlur={handleNewPasswordBlur}
          error={errors.newPassword}
          autoComplete="new-password"
          minLength={8}
          maxLength={16}
          required
        />

        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save New Password'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
