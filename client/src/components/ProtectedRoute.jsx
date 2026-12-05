import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function getHomePathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'store_owner') return '/owner';
  return '/stores';
}

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="container">
        <p>Loading your session...</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return children;
}
