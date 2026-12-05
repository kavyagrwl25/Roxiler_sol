import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { FormField } from '../components/FormField.jsx';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge } from '../components/StarRating.jsx';
import {
  ROLE_LABELS,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

function AddUserModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
    role: 'user',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ name: '', email: '', address: '', password: '', role: 'user' });
      setErrors({});
      setServerError('');
    }
  }, [open]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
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
    const filtered = Object.fromEntries(Object.entries(nextErrors).filter(([, v]) => Boolean(v)));

    if (Object.keys(filtered).length > 0) {
      setErrors(filtered);
      const firstKey = ['name', 'email', 'address', 'password'].find((k) => filtered[k]);
      document.getElementById(`add-user-${firstKey}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/admin/users', { method: 'POST', body: form });
      onCreated();
      onClose();
    } catch (err) {
      setServerError(err.message);
      if (err.errors) setErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog open={open} onClose={onClose} title="Add New User" titleId="add-user-title">
      {serverError && (
        <div role="alert" className="alert alert-error">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="add-user-name"
          label="Full Name"
          hint={`20–60 characters (${form.name.trim().length}/60).`}
          value={form.name}
          onChange={(e) => updateField('name', e.target.value)}
          onBlur={() => form.name && setErrors((p) => ({ ...p, name: validateName(form.name) }))}
          error={errors.name}
          minLength={20}
          maxLength={60}
          required
        />

        <FormField
          id="add-user-email"
          label="Email Address"
          type="email"
          hint="Format: you@example.com"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
          onBlur={() => form.email && setErrors((p) => ({ ...p, email: validateEmail(form.email) }))}
          error={errors.email}
          required
        />

        <FormField
          id="add-user-address"
          label="Address"
          type="textarea"
          hint={`Maximum 400 characters (${form.address.trim().length}/400).`}
          value={form.address}
          onChange={(e) => updateField('address', e.target.value)}
          onBlur={() =>
            form.address && setErrors((p) => ({ ...p, address: validateAddress(form.address) }))
          }
          error={errors.address}
          maxLength={400}
          required
        />

        <FormField
          id="add-user-password"
          label="Password"
          type="password"
          hint="8–16 characters, with at least 1 uppercase letter and 1 special character."
          value={form.password}
          onChange={(e) => updateField('password', e.target.value)}
          onBlur={() =>
            form.password && setErrors((p) => ({ ...p, password: validatePassword(form.password) }))
          }
          error={errors.password}
          minLength={8}
          maxLength={16}
          required
        />

        <FormField
          id="add-user-role"
          label="Role"
          type="select"
          value={form.role}
          onChange={(e) => updateField('role', e.target.value)}
          options={[
            { value: 'user', label: 'Normal User' },
            { value: 'admin', label: 'System Administrator' },
            { value: 'store_owner', label: 'Store Owner' },
          ]}
          required
        />

        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

function AddStoreModal({ open, onClose, onCreated, storeOwners }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerMode: 'create',
    ownerId: '',
    ownerPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        name: '',
        email: '',
        address: '',
        ownerMode: 'create',
        ownerId: '',
        ownerPassword: '',
      });
      setErrors({});
      setServerError('');
    }
  }, [open]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const nextErrors = {
      name: validateName(form.name, 'Store name'),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
    };

    if (form.ownerMode === 'create') {
      nextErrors.ownerPassword = validatePassword(form.ownerPassword, 'Owner password');
    }

    const filtered = Object.fromEntries(Object.entries(nextErrors).filter(([, v]) => Boolean(v)));

    if (Object.keys(filtered).length > 0) {
      setErrors(filtered);
      const firstKey = ['name', 'email', 'address', 'ownerPassword'].find((k) => filtered[k]);
      document.getElementById(`add-store-${firstKey}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/admin/stores', {
        method: 'POST',
        body: {
          name: form.name,
          email: form.email,
          address: form.address,
          createOwnerLogin: form.ownerMode === 'create',
          ownerPassword: form.ownerMode === 'create' ? form.ownerPassword : '',
          ownerId: form.ownerMode === 'existing' && form.ownerId ? Number(form.ownerId) : null,
        },
      });
      onCreated();
      onClose();
    } catch (err) {
      setServerError(err.message);
      if (err.errors) setErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog open={open} onClose={onClose} title="Add New Store" titleId="add-store-title">
      {serverError && (
        <div role="alert" className="alert alert-error">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="add-store-name"
          label="Store Name"
          hint={`20–60 characters (${form.name.trim().length}/60).`}
          value={form.name}
          onChange={(e) => updateField('name', e.target.value)}
          onBlur={() =>
            form.name && setErrors((p) => ({ ...p, name: validateName(form.name, 'Store name') }))
          }
          error={errors.name}
          minLength={20}
          maxLength={60}
          required
        />

        <FormField
          id="add-store-email"
          label="Store Email"
          type="email"
          hint="Format: store@example.com"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
          onBlur={() => form.email && setErrors((p) => ({ ...p, email: validateEmail(form.email) }))}
          error={errors.email}
          required
        />

        <FormField
          id="add-store-address"
          label="Store Address"
          type="textarea"
          hint={`Maximum 400 characters (${form.address.trim().length}/400).`}
          value={form.address}
          onChange={(e) => updateField('address', e.target.value)}
          onBlur={() =>
            form.address && setErrors((p) => ({ ...p, address: validateAddress(form.address) }))
          }
          error={errors.address}
          maxLength={400}
          required
        />

        <FormField
          id="add-store-ownerMode"
          label="Store Owner Account"
          type="select"
          value={form.ownerMode}
          onChange={(e) => updateField('ownerMode', e.target.value)}
          options={[
            { value: 'create', label: 'Create a Store Owner login with this store email' },
            { value: 'existing', label: 'Link an existing Store Owner account' },
            { value: 'none', label: 'Leave owner unassigned' },
          ]}
        />

        {form.ownerMode === 'create' && (
          <FormField
            id="add-store-ownerPassword"
            label="Store Owner Password"
            type="password"
            hint="8–16 characters, with at least 1 uppercase letter and 1 special character."
            value={form.ownerPassword}
            onChange={(e) => updateField('ownerPassword', e.target.value)}
            onBlur={() =>
              form.ownerPassword &&
              setErrors((p) => ({
                ...p,
                ownerPassword: validatePassword(form.ownerPassword, 'Owner password'),
              }))
            }
            error={errors.ownerPassword}
            minLength={8}
            maxLength={16}
            required
          />
        )}

        {form.ownerMode === 'existing' && (
          <FormField
            id="add-store-ownerId"
            label="Select Existing Store Owner"
            type="select"
            value={form.ownerId}
            onChange={(e) => updateField('ownerId', e.target.value)}
            options={[
              { value: '', label: '-- Choose a Store Owner --' },
              ...storeOwners.map((owner) => ({
                value: String(owner.id),
                label: `${owner.name} (${owner.email})`,
              })),
            ]}
          />
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Store'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

function UserDetailsModal({ userId, onClose }) {
  const [userDetail, setUserDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) {
      setUserDetail(null);
      return;
    }

    setLoading(true);
    setError('');
    apiRequest(`/admin/users/${userId}`)
      .then((data) => setUserDetail(data.user))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <ModalDialog
      open={Boolean(userId)}
      onClose={onClose}
      title="User Details"
      titleId="user-details-title"
    >
      {loading && <p>Loading user details...</p>}
      {error && (
        <div role="alert" className="alert alert-error">
          {error}
        </div>
      )}
      {userDetail && !loading && (
        <dl className="detail-list">
          <div className="detail-item">
            <dt>Name</dt>
            <dd>{userDetail.name}</dd>
          </div>
          <div className="detail-item">
            <dt>Email</dt>
            <dd>{userDetail.email}</dd>
          </div>
          <div className="detail-item">
            <dt>Address</dt>
            <dd>{userDetail.address}</dd>
          </div>
          <div className="detail-item">
            <dt>Role</dt>
            <dd>
              <span className={`role-badge role-${userDetail.role}`}>
                {ROLE_LABELS[userDetail.role] || userDetail.role}
              </span>
            </dd>
          </div>

          {userDetail.role === 'store_owner' && (
            <>
              <div className="detail-item">
                <dt>Store Owner Rating</dt>
                <dd>
                  <RatingBadge value={userDetail.rating} count={userDetail.totalRatings} />
                </dd>
              </div>
              {userDetail.stores?.length > 0 && (
                <div className="detail-item">
                  <dt>Owned Store(s)</dt>
                  <dd>
                    {userDetail.stores.map((s) => (
                      <div key={s.id} style={{ marginTop: '0.25rem' }}>
                        <strong>{s.name}</strong> — <RatingBadge value={s.averageRating} count={s.ratingCount} />
                      </div>
                    ))}
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>
      )}
    </ModalDialog>
  );
}

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('stores');
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [stores, setStores] = useState([]);
  const [users, setUsers] = useState([]);
  const [storeOwners, setStoreOwners] = useState([]);
  const [error, setError] = useState('');

  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [storeSort, setStoreSort] = useState({ sortBy: 'name', sortDir: 'asc' });

  const [userFilters, setUserFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [userSort, setUserSort] = useState({ sortBy: 'name', sortDir: 'asc' });

  const [addUserOpen, setAddUserOpen] = useState(false);
  const [addStoreOpen, setAddStoreOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  useEffect(() => {
    document.title = 'Admin Dashboard | StorePulse';
  }, []);

  const loadStatsAndOwners = useCallback(async () => {
    try {
      const [statsData, ownersData] = await Promise.all([
        apiRequest('/admin/dashboard'),
        apiRequest('/admin/users?role=store_owner&sortBy=name&sortDir=asc'),
      ]);
      setStats(statsData);
      setStoreOwners(ownersData.users);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadStores = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        sortBy: storeSort.sortBy,
        sortDir: storeSort.sortDir,
      });
      if (storeFilters.name.trim()) params.set('name', storeFilters.name.trim());
      if (storeFilters.email.trim()) params.set('email', storeFilters.email.trim());
      if (storeFilters.address.trim()) params.set('address', storeFilters.address.trim());

      const data = await apiRequest(`/admin/stores?${params.toString()}`);
      setStores(data.stores);
    } catch (err) {
      setError(err.message);
    }
  }, [storeFilters, storeSort]);

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        sortBy: userSort.sortBy,
        sortDir: userSort.sortDir,
      });
      if (userFilters.name.trim()) params.set('name', userFilters.name.trim());
      if (userFilters.email.trim()) params.set('email', userFilters.email.trim());
      if (userFilters.address.trim()) params.set('address', userFilters.address.trim());
      if (userFilters.role) params.set('role', userFilters.role);

      const data = await apiRequest(`/admin/users?${params.toString()}`);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    }
  }, [userFilters, userSort]);

  useEffect(() => {
    loadStatsAndOwners();
  }, [loadStatsAndOwners]);

  useEffect(() => {
    const t = setTimeout(loadStores, 160);
    return () => clearTimeout(t);
  }, [loadStores]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 160);
    return () => clearTimeout(t);
  }, [loadUsers]);

  function refreshAll() {
    loadStatsAndOwners();
    loadStores();
    loadUsers();
  }

  const storeColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true, cellClassName: 'address-cell' },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <RatingBadge value={row.rating} count={row.ratingCount} />,
    },
  ];

  const userColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true, cellClassName: 'address-cell' },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <span className={`role-badge role-${row.role}`}>
          {ROLE_LABELS[row.role] || row.role}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-label={`View details for ${row.name}`}
          onClick={() => setSelectedUserId(row.id)}
        >
          View Details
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
            <h1 className="page-title">System Administrator Dashboard</h1>
            <p className="page-subtitle">
              Manage platform users, registered stores, filters, and ratings overview.
            </p>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setAddUserOpen(true)}
            >
              + Add User
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAddStoreOpen(true)}
            >
              + Add Store
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="alert alert-error">
            {error}
          </div>
        )}

        <section className="stats-grid" aria-label="Platform statistics">
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-meta">Admins, Store Owners & Normal Users</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
            <div className="stat-meta">Registered stores on the platform</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
            <div className="stat-meta">Ratings submitted across all stores</div>
          </div>
        </section>

        <section className="card">
          <div className="tabs" role="tablist" aria-label="Directory listings">
            <button
              type="button"
              role="tab"
              id="tab-stores"
              aria-selected={activeTab === 'stores'}
              aria-controls="panel-stores"
              className="tab-btn"
              onClick={() => setActiveTab('stores')}
            >
              Stores ({stores.length})
            </button>
            <button
              type="button"
              role="tab"
              id="tab-users"
              aria-selected={activeTab === 'users'}
              aria-controls="panel-users"
              className="tab-btn"
              onClick={() => setActiveTab('users')}
            >
              Users ({users.length})
            </button>
          </div>

          {activeTab === 'stores' && (
            <div id="panel-stores" role="tabpanel" aria-labelledby="tab-stores">
              <search>
                <form
                  className="filter-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadStores();
                  }}
                >
                  <div className="filter-field">
                    <label htmlFor="admin-store-name">Filter by Name</label>
                    <input
                      id="admin-store-name"
                      type="search"
                      className="filter-input"
                      value={storeFilters.name}
                      onChange={(e) =>
                        setStoreFilters((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Store name..."
                    />
                  </div>

                  <div className="filter-field">
                    <label htmlFor="admin-store-email">Filter by Email</label>
                    <input
                      id="admin-store-email"
                      type="search"
                      className="filter-input"
                      value={storeFilters.email}
                      onChange={(e) =>
                        setStoreFilters((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="Store email..."
                    />
                  </div>

                  <div className="filter-field">
                    <label htmlFor="admin-store-address">Filter by Address</label>
                    <input
                      id="admin-store-address"
                      type="search"
                      className="filter-input"
                      value={storeFilters.address}
                      onChange={(e) =>
                        setStoreFilters((p) => ({ ...p, address: e.target.value }))
                      }
                      placeholder="Store address..."
                    />
                  </div>

                  <div className="filter-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setStoreFilters({ name: '', email: '', address: '' })}
                    >
                      Clear Filters
                    </button>
                  </div>
                </form>
              </search>

              <SortableTable
                id="admin-stores-table"
                caption="Registered stores"
                columns={storeColumns}
                rows={stores}
                sortBy={storeSort.sortBy}
                sortDir={storeSort.sortDir}
                onSort={(sortBy, sortDir) => setStoreSort({ sortBy, sortDir })}
              />
            </div>
          )}

          {activeTab === 'users' && (
            <div id="panel-users" role="tabpanel" aria-labelledby="tab-users">
              <search>
                <form
                  className="filter-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadUsers();
                  }}
                >
                  <div className="filter-field">
                    <label htmlFor="admin-user-name">Filter by Name</label>
                    <input
                      id="admin-user-name"
                      type="search"
                      className="filter-input"
                      value={userFilters.name}
                      onChange={(e) =>
                        setUserFilters((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="User name..."
                    />
                  </div>

                  <div className="filter-field">
                    <label htmlFor="admin-user-email">Filter by Email</label>
                    <input
                      id="admin-user-email"
                      type="search"
                      className="filter-input"
                      value={userFilters.email}
                      onChange={(e) =>
                        setUserFilters((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="User email..."
                    />
                  </div>

                  <div className="filter-field">
                    <label htmlFor="admin-user-address">Filter by Address</label>
                    <input
                      id="admin-user-address"
                      type="search"
                      className="filter-input"
                      value={userFilters.address}
                      onChange={(e) =>
                        setUserFilters((p) => ({ ...p, address: e.target.value }))
                      }
                      placeholder="User address..."
                    />
                  </div>

                  <div className="filter-field">
                    <label htmlFor="admin-user-role">Filter by Role</label>
                    <select
                      id="admin-user-role"
                      className="filter-input"
                      value={userFilters.role}
                      onChange={(e) =>
                        setUserFilters((p) => ({ ...p, role: e.target.value }))
                      }
                    >
                      <option value="">All Roles</option>
                      <option value="user">Normal User</option>
                      <option value="admin">System Administrator</option>
                      <option value="store_owner">Store Owner</option>
                    </select>
                  </div>

                  <div className="filter-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() =>
                        setUserFilters({ name: '', email: '', address: '', role: '' })
                      }
                    >
                      Clear Filters
                    </button>
                  </div>
                </form>
              </search>

              <SortableTable
                id="admin-users-table"
                caption="Registered users"
                columns={userColumns}
                rows={users}
                sortBy={userSort.sortBy}
                sortDir={userSort.sortDir}
                onSort={(sortBy, sortDir) => setUserSort({ sortBy, sortDir })}
              />
            </div>
          )}
        </section>
      </main>

      <AddUserModal
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        onCreated={refreshAll}
      />

      <AddStoreModal
        open={addStoreOpen}
        onClose={() => setAddStoreOpen(false)}
        onCreated={refreshAll}
        storeOwners={storeOwners}
      />

      <UserDetailsModal
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
      />
    </div>
  );
}
