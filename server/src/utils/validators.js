const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export const ALLOWED_ROLES = ['admin', 'user', 'store_owner'];

export function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeEmail(value) {
  return normalizeText(value).toLowerCase();
}

export function validateName(value, label = 'Name') {
  const name = normalizeText(value);
  if (!name) return `${label} is required.`;
  if (name.length < 20 || name.length > 60) {
    return `${label} must be between 20 and 60 characters.`;
  }
  return null;
}

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return 'Email is required.';
  if (email.length > 255 || !EMAIL_REGEX.test(email)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateAddress(value) {
  const address = normalizeText(value);
  if (!address) return 'Address is required.';
  if (address.length > 400) {
    return 'Address must not exceed 400 characters.';
  }
  return null;
}

export function validatePassword(value, label = 'Password') {
  if (typeof value !== 'string' || value.length === 0) {
    return `${label} is required.`;
  }
  if (value.length < 8 || value.length > 16) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!UPPERCASE_REGEX.test(value)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(value)) {
    return `${label} must include at least one special character.`;
  }
  return null;
}

export function validateRating(value) {
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 5) {
    return 'Rating must be a whole number between 1 and 5.';
  }
  return null;
}

export function validateUserFields({ name, email, address, password, role }, { requireRole = false } = {}) {
  const errors = {};

  const nameError = validateName(name);
  if (nameError) errors.name = nameError;

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  const addressError = validateAddress(address);
  if (addressError) errors.address = addressError;

  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;

  if (requireRole && !ALLOWED_ROLES.includes(role)) {
    errors.role = 'Role must be admin, user, or store_owner.';
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
