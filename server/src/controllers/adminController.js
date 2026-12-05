import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import {
  ALLOWED_ROLES,
  hasErrors,
  normalizeEmail,
  normalizeText,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
  validateUserFields,
} from '../utils/validators.js';

const USER_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  role: 'u.role',
  createdAt: 'u.created_at',
};

const STORE_SORT_COLUMNS = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  rating: 'COALESCE(AVG(r.rating), 0)',
  createdAt: 's.created_at',
};

function getSortClause(sortMap, sortBy, sortDir, defaultKey = 'name') {
  const column = sortMap[sortBy] || sortMap[defaultKey];
  const direction = sortDir === 'desc' ? 'DESC' : 'ASC';
  return `${column} ${direction}, id ASC`;
}

export async function getDashboardStats(req, res, next) {
  try {
    const { rows } = await query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM stores) AS total_stores,
        (SELECT COUNT(*) FROM ratings) AS total_ratings
    `);

    const row = rows[0];
    return res.json({
      totalUsers: Number(row.total_users),
      totalStores: Number(row.total_stores),
      totalRatings: Number(row.total_ratings),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { name, email, address, role, sortBy = 'name', sortDir = 'asc' } = req.query;

    const conditions = [];
    const params = [];

    if (normalizeText(name)) {
      params.push(`%${normalizeText(name)}%`);
      conditions.push(`u.name ILIKE $${params.length}`);
    }

    if (normalizeText(email)) {
      params.push(`%${normalizeText(email)}%`);
      conditions.push(`u.email ILIKE $${params.length}`);
    }

    if (normalizeText(address)) {
      params.push(`%${normalizeText(address)}%`);
      conditions.push(`u.address ILIKE $${params.length}`);
    }

    if (role && ALLOWED_ROLES.includes(role)) {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderColumn = USER_SORT_COLUMNS[sortBy] || USER_SORT_COLUMNS.name;
    const orderDirection = sortDir === 'desc' ? 'DESC' : 'ASC';

    const { rows } = await query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.address,
         u.role,
         u.created_at,
         ROUND(AVG(r.rating), 2) AS store_rating,
         COUNT(r.id) AS total_store_ratings
       FROM users u
       LEFT JOIN stores s ON s.owner_id = u.id
       LEFT JOIN ratings r ON r.store_id = s.id
       ${whereClause}
       GROUP BY u.id
       ORDER BY ${orderColumn} ${orderDirection}, u.id ASC`,
      params
    );

    const users = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      role: row.role,
      createdAt: row.created_at,
      rating: row.role === 'store_owner' && row.store_rating !== null ? Number(row.store_rating) : null,
      totalRatings: row.role === 'store_owner' ? Number(row.total_store_ratings) : null,
    }));

    return res.json({ users });
  } catch (err) {
    return next(err);
  }
}

export async function getUserById(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    const { rows } = await query(
      `SELECT id, name, email, address, role, created_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const row = rows[0];
    let rating = null;
    let totalRatings = null;
    let stores = [];

    if (row.role === 'store_owner') {
      const storeResult = await query(
        `SELECT
           s.id,
           s.name,
           s.email,
           s.address,
           ROUND(AVG(r.rating), 2) AS average_rating,
           COUNT(r.id) AS rating_count
         FROM stores s
         LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1
         GROUP BY s.id
         ORDER BY s.name ASC`,
        [userId]
      );

      stores = storeResult.rows.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        address: s.address,
        averageRating: s.average_rating !== null ? Number(s.average_rating) : null,
        ratingCount: Number(s.rating_count),
      }));

      const aggResult = await query(
        `SELECT ROUND(AVG(r.rating), 2) AS average_rating, COUNT(r.id) AS rating_count
         FROM stores s
         JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1`,
        [userId]
      );

      rating = aggResult.rows[0].average_rating !== null ? Number(aggResult.rows[0].average_rating) : null;
      totalRatings = Number(aggResult.rows[0].rating_count);
    }

    return res.json({
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        address: row.address,
        role: row.role,
        createdAt: row.created_at,
        rating,
        totalRatings,
        stores,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, address, password, role = 'user' } = req.body || {};
    const errors = validateUserFields({ name, email, address, password, role }, { requireRole: true });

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
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role, created_at`,
      [cleanName, cleanEmail, passwordHash, cleanAddress, role]
    );

    const user = rows[0];
    return res.status(201).json({
      message: 'User added successfully.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listStores(req, res, next) {
  try {
    const { name, email, address, sortBy = 'name', sortDir = 'asc' } = req.query;

    const conditions = [];
    const params = [];

    if (normalizeText(name)) {
      params.push(`%${normalizeText(name)}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
    }

    if (normalizeText(email)) {
      params.push(`%${normalizeText(email)}%`);
      conditions.push(`s.email ILIKE $${params.length}`);
    }

    if (normalizeText(address)) {
      params.push(`%${normalizeText(address)}%`);
      conditions.push(`s.address ILIKE $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderColumn = STORE_SORT_COLUMNS[sortBy] || STORE_SORT_COLUMNS.name;
    const orderDirection = sortDir === 'desc' ? 'DESC' : 'ASC';

    const { rows } = await query(
      `SELECT
         s.id,
         s.name,
         s.email,
         s.address,
         s.owner_id,
         u.name AS owner_name,
         ROUND(AVG(r.rating), 2) AS average_rating,
         COUNT(r.id) AS rating_count,
         s.created_at
       FROM stores s
       LEFT JOIN users u ON u.id = s.owner_id
       LEFT JOIN ratings r ON r.store_id = s.id
       ${whereClause}
       GROUP BY s.id, u.name
       ORDER BY ${orderColumn} ${orderDirection}, s.id ASC`,
      params
    );

    const stores = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      ownerId: row.owner_id,
      ownerName: row.owner_name,
      rating: row.average_rating !== null ? Number(row.average_rating) : null,
      ratingCount: Number(row.rating_count),
      createdAt: row.created_at,
    }));

    return res.json({ stores });
  } catch (err) {
    return next(err);
  }
}

export async function createStore(req, res, next) {
  try {
    const {
      name,
      email,
      address,
      ownerId = null,
      createOwnerLogin = false,
      ownerPassword = '',
    } = req.body || {};

    const errors = {};
    const nameError = validateName(name, 'Store name');
    if (nameError) errors.name = nameError;

    const emailError = validateEmail(email);
    if (emailError) errors.email = emailError;

    const addressError = validateAddress(address);
    if (addressError) errors.address = addressError;

    if (createOwnerLogin) {
      const pwError = validatePassword(ownerPassword, 'Owner password');
      if (pwError) errors.ownerPassword = pwError;
    }

    if (hasErrors(errors)) {
      return res.status(400).json({ message: 'Please fix the highlighted errors.', errors });
    }

    const cleanName = normalizeText(name);
    const cleanEmail = normalizeEmail(email);
    const cleanAddress = normalizeText(address);

    const existingStore = await query('SELECT id FROM stores WHERE email = $1', [cleanEmail]);
    if (existingStore.rows.length > 0) {
      return res.status(409).json({
        message: 'A store with this email already exists.',
        errors: { email: 'A store with this email already exists.' },
      });
    }

    const created = await withTransaction(async (txQuery) => {
      let resolvedOwnerId = null;

      if (createOwnerLogin) {
        const existingUser = await txQuery('SELECT id FROM users WHERE email = $1', [cleanEmail]);
        if (existingUser.rows.length > 0) {
          const conflictError = new Error('A user account with this email already exists.');
          conflictError.status = 409;
          throw conflictError;
        }
        const passwordHash = await bcrypt.hash(ownerPassword, 10);
        const ownerResult = await txQuery(
          `INSERT INTO users (name, email, password_hash, address, role)
           VALUES ($1, $2, $3, $4, 'store_owner')
           RETURNING id`,
          [cleanName, cleanEmail, passwordHash, cleanAddress]
        );
        resolvedOwnerId = ownerResult.rows[0].id;
      } else if (ownerId !== null && ownerId !== '' && ownerId !== undefined) {
        const parsedOwnerId = Number(ownerId);
        if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
          const invalidErr = new Error('Selected store owner is invalid.');
          invalidErr.status = 400;
          throw invalidErr;
        }
        const ownerCheck = await txQuery(
          'SELECT id, role FROM users WHERE id = $1',
          [parsedOwnerId]
        );
        if (ownerCheck.rows.length === 0 || ownerCheck.rows[0].role !== 'store_owner') {
          const invalidErr = new Error('Selected user must exist and have the Store Owner role.');
          invalidErr.status = 400;
          throw invalidErr;
        }
        resolvedOwnerId = parsedOwnerId;
      }

      const storeResult = await txQuery(
        `INSERT INTO stores (name, email, address, owner_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, address, owner_id, created_at`,
        [cleanName, cleanEmail, cleanAddress, resolvedOwnerId]
      );

      return storeResult.rows[0];
    });

    return res.status(201).json({
      message: 'Store added successfully.',
      store: {
        id: created.id,
        name: created.name,
        email: created.email,
        address: created.address,
        ownerId: created.owner_id,
        rating: null,
        ratingCount: 0,
        createdAt: created.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}
