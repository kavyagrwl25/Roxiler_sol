import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Navbar } from '../components/Navbar.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge } from '../components/StarRating.jsx';

export function OwnerDashboardPage() {
  const [dashboard, setDashboard] = useState({
    stores: [],
    averageRating: null,
    totalRatings: 0,
    ratings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');

  useEffect(() => {
    document.title = 'Store Owner Dashboard | StorePulse';
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ sortBy, sortDir });
      const data = await apiRequest(`/owner/dashboard?${params.toString()}`);
      setDashboard(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortDir]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const columns = [
    { key: 'userName', label: 'Customer Name', sortable: true },
    { key: 'userEmail', label: 'Customer Email', sortable: true },
    {
      key: 'userAddress',
      label: 'Customer Address',
      sortable: false,
      cellClassName: 'address-cell',
    },
    ...(dashboard.stores.length > 1
      ? [{ key: 'storeName', label: 'Store', sortable: true }]
      : []),
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <RatingBadge value={row.rating} />,
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      sortable: true,
      render: (row) => new Date(row.updatedAt).toLocaleDateString(),
    },
  ];

  const primaryStore = dashboard.stores[0];

  return (
    <div className="app-shell">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Store Owner Dashboard</h1>
            <p className="page-subtitle">
              {primaryStore
                ? `${primaryStore.name} — ${primaryStore.address}`
                : 'Monitor your store average rating and customer feedback.'}
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="alert alert-error">
            {error}
          </div>
        )}

        <section className="stats-grid" aria-label="Store performance summary">
          <div className="stat-card">
            <div className="stat-label">Average Store Rating</div>
            <div className="stat-value">
              {dashboard.averageRating !== null ? (
                <>
                  <span className="star-glyph" aria-hidden="true">★ </span>
                  {dashboard.averageRating.toFixed(2)}
                </>
              ) : (
                '—'
              )}
            </div>
            <div className="stat-meta">
              {dashboard.averageRating !== null
                ? 'Out of 5.00 stars'
                : 'No ratings submitted yet'}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Total Submitted Ratings</div>
            <div className="stat-value">{dashboard.totalRatings}</div>
            <div className="stat-meta">Ratings received from users</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Assigned Store(s)</div>
            <div className="stat-value">{dashboard.stores.length}</div>
            <div className="stat-meta">
              {primaryStore ? primaryStore.email : 'No store linked yet'}
            </div>
          </div>
        </section>

        <section className="card">
          {loading && dashboard.ratings.length === 0 ? (
            <p>Loading customer ratings...</p>
          ) : (
            <SortableTable
              id="owner-ratings-table"
              caption="Users who submitted ratings for your store"
              columns={columns}
              rows={dashboard.ratings}
              sortBy={sortBy}
              sortDir={sortDir}
              onSort={(col, dir) => {
                setSortBy(col);
                setSortDir(dir);
              }}
              emptyMessage="No users have rated your store yet."
            />
          )}
        </section>
      </main>
    </div>
  );
}
