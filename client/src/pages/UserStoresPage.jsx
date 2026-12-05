import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge, StarPicker } from '../components/StarRating.jsx';

export function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nameFilter, setNameFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  const [activeStore, setActiveStore] = useState(null);
  const [selectedRating, setSelectedRating] = useState(5);
  const [ratingError, setRatingError] = useState('');
  const [savingRating, setSavingRating] = useState(false);

  useEffect(() => {
    document.title = 'Registered Stores | StorePulse';
  }, []);

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        sortBy,
        sortDir,
      });
      if (nameFilter.trim()) params.set('name', nameFilter.trim());
      if (addressFilter.trim()) params.set('address', addressFilter.trim());

      const data = await apiRequest(`/stores?${params.toString()}`);
      setStores(data.stores);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [nameFilter, addressFilter, sortBy, sortDir]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStores();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadStores]);

  function openRatingModal(store) {
    setActiveStore(store);
    setSelectedRating(store.userRating ?? 5);
    setRatingError('');
  }

  async function handleSaveRating(event) {
    event.preventDefault();
    if (!activeStore) return;

    setSavingRating(true);
    setRatingError('');
    try {
      await apiRequest(`/stores/${activeStore.id}/rating`, {
        method: 'PUT',
        body: { rating: selectedRating },
      });
      setActiveStore(null);
      await loadStores();
    } catch (err) {
      setRatingError(err.message);
    } finally {
      setSavingRating(false);
    }
  }

  function handleClearFilters() {
    setNameFilter('');
    setAddressFilter('');
  }

  const columns = [
    { key: 'name', label: 'Store Name', sortable: true },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      cellClassName: 'address-cell',
    },
    {
      key: 'overallRating',
      label: 'Overall Rating',
      sortable: true,
      render: (row) => <RatingBadge value={row.overallRating} count={row.ratingCount} />,
    },
    {
      key: 'userRating',
      label: 'Your Submitted Rating',
      sortable: true,
      render: (row) =>
        row.userRating ? (
          <RatingBadge value={row.userRating} />
        ) : (
          <span className="rating-muted">Not rated</span>
        ),
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className={`btn btn-sm ${row.userRating ? 'btn-secondary' : 'btn-primary'}`}
          aria-label={
            row.userRating ? `Modify rating for ${row.name}` : `Submit rating for ${row.name}`
          }
          onClick={() => openRatingModal(row)}
        >
          {row.userRating ? 'Modify Rating' : 'Submit Rating'}
        </button>
      ),
    },
  ];

  return (
    <div className="app-shell">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Registered Stores</h1>
            <p className="page-subtitle">
              Search stores by name or address, view ratings, and submit or update your rating.
            </p>
          </div>
        </div>

        <section className="card">
          <search>
            <form
              className="filter-form"
              onSubmit={(e) => {
                e.preventDefault();
                loadStores();
              }}
            >
              <div className="filter-field">
                <label htmlFor="store-search-name">Search by Store Name</label>
                <input
                  id="store-search-name"
                  type="search"
                  className="filter-input"
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  placeholder="Filter store name..."
                />
              </div>

              <div className="filter-field">
                <label htmlFor="store-search-address">Search by Address</label>
                <input
                  id="store-search-address"
                  type="search"
                  className="filter-input"
                  value={addressFilter}
                  onChange={(e) => setAddressFilter(e.target.value)}
                  placeholder="Filter city or street..."
                />
              </div>

              <div className="filter-actions">
                <button type="submit" className="btn btn-primary">
                  Search
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClearFilters}
                >
                  Clear
                </button>
              </div>
            </form>
          </search>

          {error && (
            <div role="alert" className="alert alert-error">
              {error}
            </div>
          )}

          {loading && stores.length === 0 ? (
            <p>Loading stores...</p>
          ) : (
            <SortableTable
              id="user-stores-table"
              caption="All registered stores"
              columns={columns}
              rows={stores}
              sortBy={sortBy}
              sortDir={sortDir}
              onSort={(col, dir) => {
                setSortBy(col);
                setSortDir(dir);
              }}
              emptyMessage="No stores match your search."
            />
          )}
        </section>
      </main>

      <ModalDialog
        open={Boolean(activeStore)}
        onClose={() => setActiveStore(null)}
        title={activeStore?.userRating ? 'Modify Your Rating' : 'Submit Store Rating'}
        titleId="rate-store-title"
      >
        {activeStore && (
          <form onSubmit={handleSaveRating}>
            <p style={{ marginBottom: '0.75rem' }}>
              <strong>{activeStore.name}</strong>
              <br />
              <span className="hint">{activeStore.address}</span>
            </p>

            {ratingError && (
              <div role="alert" className="alert alert-error">
                {ratingError}
              </div>
            )}

            <StarPicker
              name="store-rating"
              value={selectedRating}
              onChange={setSelectedRating}
            />

            <div className="dialog-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setActiveStore(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingRating}>
                {savingRating ? 'Saving...' : 'Save Rating'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
