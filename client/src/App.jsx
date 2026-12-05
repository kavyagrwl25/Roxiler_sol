import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getHomePathForRole, ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { UserStoresPage } from './pages/UserStoresPage.jsx';

function RoleHomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <main className="container">
        <p>Loading your session...</p>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomePathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoleHomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/stores"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <UserStoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner"
            element={
              <ProtectedRoute allowedRoles={['store_owner']}>
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
