import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

// Redirects authenticated users away from auth pages (login, register, etc.)
export function PublicOnlyRoute({ redirectTo = '/dashboard' }) {
    const { user } = useAuth();

    if (user) {
        return <Navigate to={redirectTo} replace />;
    }

    return <Outlet />;
}
