import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import {
  hasErrors,
  normalizeEmail,
  normalizeText,
  validateEmail,
  validatePassword,
  validateUserFields,
} from '../utils/validators.js';

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function signup(req, res, next) {
  try {
    const { name, email, address, password } = req.body || {};
    const errors = validateUserFields({ name, email, address, password });

    if (hasErrors(errors)) {
      return res.status(400).json({ message: 'Please fix the highlighted errors.', errors });
    }

    const cleanName = normalizeText(name);
    const cleanEmail = normalizeEmail(email);
    const cleanAddress = normalizeText(address);

    const existing = await query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, 'user')
       RETURNING id, name, email, address, role, created_at`,
      [cleanName, cleanEmail, passwordHash, cleanAddress]
    );

    const user = formatUser(rows[0]);
    const token = signToken(user);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const errors = {};

    const emailError = validateEmail(email);
    if (emailError) errors.email = emailError;
    if (typeof password !== 'string' || password.length === 0) {
      errors.password = 'Password is required.';
    }

    if (hasErrors(errors)) {
      return res.status(400).json({ message: 'Please enter a valid email and password.', errors });
    }

    const cleanEmail = normalizeEmail(email);
    const { rows } = await query(
      `SELECT id, name, email, password_hash, address, role, created_at
       FROM users
       WHERE email = $1`,
      [cleanEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const userRow = rows[0];
    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = formatUser(userRow);
    const token = signToken(user);

    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export function getMe(req, res) {
  return res.json({ user: formatUser(req.user) });
}

export async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};
    const errors = {};

    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      errors.currentPassword = 'Current password is required.';
    }

    const newPasswordError = validatePassword(newPassword, 'New password');
    if (newPasswordError) {
      errors.newPassword = newPasswordError;
    }

    if (hasErrors(errors)) {
      return res.status(400).json({ message: 'Please fix the highlighted errors.', errors });
    }

    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!matches) {
      return res.status(400).json({
        message: 'Current password is incorrect.',
        errors: { currentPassword: 'Current password is incorrect.' },
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}
