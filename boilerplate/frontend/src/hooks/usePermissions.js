import { useAuth } from '../context/AuthContext';

/**
 * Hook to check for RBAC permissions on the frontend.
 * Consumes the user permissions from the AuthContext.
 */
export const usePermissions = () => {
    const { user } = useAuth();

    // In a real app, user.permissions would be returned from the /auth/me or /auth/login endpoint.
    // Let's assume user object has a permissions list.
    const permissions = user?.permissions || [];

    const hasPermission = (permissionRequired) => {
        if (user?.is_superuser) return true;

        return permissions.some(perm => {
            // Direct match
            if (perm === permissionRequired) return true;

            // Wildcard match (e.g., 'user:*' matches 'user:read')
            if (perm.endsWith(':*')) {
                const resource = perm.split(':')[0];
                if (permissionRequired.startsWith(`${resource}:`)) {
                    return true;
                }
            }
            return false;
        });
    };

    return { hasPermission };
};
