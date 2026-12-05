const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(value, label = 'Name') {
  const text = (value || '').trim();
  if (!text) return `${label} is required.`;
  if (text.length < 20 || text.length > 60) {
    return `${label} must be between 20 and 60 characters (currently ${text.length}).`;
  }
  return '';
}

export function validateEmail(value) {
  const text = (value || '').trim().toLowerCase();
  if (!text) return 'Email is required.';
  if (!EMAIL_REGEX.test(text)) {
    return 'Enter an email address in the format you@example.com.';
  }
  return '';
}

export function validateAddress(value) {
  const text = (value || '').trim();
  if (!text) return 'Address is required.';
  if (text.length > 400) {
    return `Address must not exceed 400 characters (currently ${text.length}).`;
  }
  return '';
}

export function validatePassword(value, label = 'Password') {
  if (!value) return `${label} is required.`;
  if (value.length < 8 || value.length > 16) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!UPPERCASE_REGEX.test(value)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(value)) {
    return `${label} must include at least one special character (e.g. @, #, !, $).`;
  }
  return '';
}

export const ROLE_LABELS = {
  admin: 'System Administrator',
  user: 'Normal User',
  store_owner: 'Store Owner',
};
