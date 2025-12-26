import React from 'react';
import { usePermissions } from '../hooks/usePermissions';

/**
 * Wrapper component to conditionally render children based on RBAC permissions.
 */
export const RBACWrapper = ({ permission, children, fallback = null }) => {
    const { hasPermission } = usePermissions();

    if (!hasPermission(permission)) {
        return fallback;
    }

    return <>{children}</>;
};
