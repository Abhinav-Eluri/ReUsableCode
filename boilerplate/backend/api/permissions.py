from rest_framework import permissions
from .access_control import has_permission

class HasRBACPermission(permissions.BasePermission):
    """
    Custom permission to check RBAC permissions.
    Expects the required permission string to be set on the view.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
            
        required_permission = getattr(view, 'required_permission', None)
        if not required_permission:
            # If no permission is specified, deny by default unless it's a superuser
            return request.user.is_superuser
            
        return has_permission(request.user, required_permission)
