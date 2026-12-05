import { query } from '../config/db.js';

const RATING_SORT_COLUMNS = {
  userName: 'u.name',
  userEmail: 'u.email',
  storeName: 's.name',
  rating: 'r.rating',
  updatedAt: 'r.updated_at',
};

export async function getOwnerDashboard(req, res, next) {
  try {
    const { sortBy = 'updatedAt', sortDir = 'desc' } = req.query;

    const storesResult = await query(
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
      [req.user.id]
    );

    const stores = storesResult.rows.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      averageRating: s.average_rating !== null ? Number(s.average_rating) : null,
      ratingCount: Number(s.rating_count),
    }));

    const summaryResult = await query(
      `SELECT
         ROUND(AVG(r.rating), 2) AS average_rating,
         COUNT(r.id) AS total_ratings
       FROM stores s
       JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = $1`,
      [req.user.id]
    );

    const summaryRow = summaryResult.rows[0];
    const orderColumn = RATING_SORT_COLUMNS[sortBy] || RATING_SORT_COLUMNS.updatedAt;
    const orderDirection = sortDir === 'asc' ? 'ASC' : 'DESC';

    const ratingsResult = await query(
      `SELECT
         r.id,
         r.rating,
         r.created_at,
         r.updated_at,
         s.id AS store_id,
         s.name AS store_name,
         u.id AS user_id,
         u.name AS user_name,
         u.email AS user_email,
         u.address AS user_address
       FROM ratings r
       JOIN stores s ON s.id = r.store_id
       JOIN users u ON u.id = r.user_id
       WHERE s.owner_id = $1
       ORDER BY ${orderColumn} ${orderDirection}, r.id ASC`,
      [req.user.id]
    );

    const ratings = ratingsResult.rows.map((row) => ({
      id: row.id,
      rating: Number(row.rating),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      storeId: row.store_id,
      storeName: row.store_name,
      userId: row.user_id,
      userName: row.user_name,
      userEmail: row.user_email,
      userAddress: row.user_address,
    }));

    return res.json({
      stores,
      averageRating: summaryRow.average_rating !== null ? Number(summaryRow.average_rating) : null,
      totalRatings: Number(summaryRow.total_ratings),
      ratings,
    });
  } catch (err) {
    return next(err);
  }
}
