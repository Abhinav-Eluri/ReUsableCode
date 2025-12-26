from django.core.cache import cache
from .models import Permission

def get_user_permissions(user):
    """
    Fetches all permissions for a user from their roles and caches them.
    """
    if not user.is_authenticated:
        return set()

    cache_key = f"user_permissions_{user.id}"
    permissions = cache.get(cache_key)

    if permissions is None:
        # Fetch permissions from all active roles
        permissions = set(
            Permission.objects.filter(
                roles__users=user,
                roles__is_active=True
            ).values_list('name', flat=True)
        )
        # Cache for 1 hour (3600 seconds)
        cache.set(cache_key, permissions, 3600)

    return permissions

def has_permission(user, permission_required):
    """
    Checks if a user has a specific permission, supporting wildcards.
    Example: 'user:read' matches 'user:*'
    """
    if not user.is_authenticated:
        return False

    # Superuser has all permissions
    if user.is_superuser:
        return True

    user_permissions = get_user_permissions(user)

    for perm in user_permissions:
        # Direct match
        if perm == permission_required:
            return True
        
        # Wildcard match (e.g., 'user:*' matches 'user:read')
        if perm.endswith(':*'):
            resource = perm.split(':')[0]
            if permission_required.startswith(f"{resource}:"):
                return True
                
    return False

def clear_permissions_cache(user):
    """
    Clears the cached permissions for a user.
    """
    cache_key = f"user_permissions_{user.id}"
    cache.delete(cache_key)
