import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button, EmptyState, LoadingState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../utils/roleRouting';

export function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState message="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <EmptyState
          title="Access Restricted"
          description="Your account role does not have permission to view this portal section."
          action={<Button to={getRoleHomePath(user.role)}>Go to My Portal</Button>}
        />
      </div>
    );
  }

  return <Outlet />;
}
