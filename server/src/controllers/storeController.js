import { query } from '../config/db.js';
import { normalizeText, validateRating } from '../utils/validators.js';

const STORE_SORT_COLUMNS = {
  name: 's.name',
  address: 's.address',
  overallRating: 'COALESCE(AVG(r.rating), 0)',
  userRating: 'COALESCE(MAX(CASE WHEN r.user_id = $1 THEN r.rating END), 0)',
};

export async function listStoresForUser(req, res, next) {
  try {
    const { name, address, search, sortBy = 'name', sortDir = 'asc' } = req.query;

    const params = [req.user.id];
    const conditions = [];

    if (normalizeText(search)) {
      params.push(`%${normalizeText(search)}%`);
      conditions.push(`(s.name ILIKE $${params.length} OR s.address ILIKE $${params.length})`);
    }

    if (normalizeText(name)) {
      params.push(`%${normalizeText(name)}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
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
         s.address,
         ROUND(AVG(r.rating), 2) AS overall_rating,
         COUNT(r.id) AS rating_count,
         MAX(CASE WHEN r.user_id = $1 THEN r.rating END) AS user_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       ${whereClause}
       GROUP BY s.id
       ORDER BY ${orderColumn} ${orderDirection}, s.id ASC`,
      params
    );

    const stores = rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      overallRating: row.overall_rating !== null ? Number(row.overall_rating) : null,
      ratingCount: Number(row.rating_count),
      userRating: row.user_rating !== null ? Number(row.user_rating) : null,
    }));

    return res.json({ stores });
  } catch (err) {
    return next(err);
  }
}

export async function submitOrUpdateRating(req, res, next) {
  try {
    const storeId = Number(req.params.id);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return res.status(400).json({ message: 'Invalid store ID.' });
    }

    const { rating } = req.body || {};
    const ratingError = validateRating(rating);
    if (ratingError) {
      return res.status(400).json({
        message: ratingError,
        errors: { rating: ratingError },
      });
    }

    const storeCheck = await query('SELECT id FROM stores WHERE id = $1', [storeId]);
    if (storeCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    const { rows } = await query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, store_id)
       DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()
       RETURNING id, user_id, store_id, rating, created_at, updated_at`,
      [req.user.id, storeId, Number(rating)]
    );

    return res.json({
      message: 'Rating saved successfully.',
      rating: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}
