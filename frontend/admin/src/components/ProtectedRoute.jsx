import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Defense in depth: even if a non-admin token somehow ended up stored,
  // never render admin screens for it.
  if (user.role !== 'admin' && user.role !== 'superadmin') {
    return <Navigate to="/login" replace />;
  }

  return children;
}
