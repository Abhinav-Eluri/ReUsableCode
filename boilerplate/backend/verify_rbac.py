import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import User, Role, Permission
from api.access_control import has_permission, get_user_permissions

def verify_rbac():
    print("--- RBAC Verification Start ---")
    
    # 1. Check if test user exists
    email = "test@gmail.com"
    password = "TestUser@123"
    user, created = User.objects.get_or_create(
        email=email,
        defaults={'username': 'testuser', 'first_name': 'Test', 'last_name': 'User'}
    )
    if created:
        user.set_password(password)
        user.save()
        print(f"Created test user: {email}")
    else:
        print(f"Test user already exists: {email}")

    # 2. Assign 'User' role
    user_role = Role.objects.get(name='User')
    user.roles.add(user_role)
    print(f"Assigned 'User' role to {email}")

    # 3. Verify permissions (Foundation & Structure)
    perms = get_user_permissions(user)
    print(f"User permissions: {perms}")
    
    # Should have user:read from 'User' role
    assert 'user:read' in perms, "Missing user:read permission"
    assert has_permission(user, 'user:read'), "has_permission failed for user:read"
    
    # Should NOT have system:admin
    assert not has_permission(user, 'system:admin'), "User should NOT have system:admin"
    print("Basic permission checks passed.")

    # 4. Verify Wildcards (Evaluation Logic)
    admin_role = Role.objects.get(name='Admin')
    user.roles.add(admin_role)
    print("Assigned 'Admin' role (has user:*)")
    
    # Now should have full user access
    assert has_permission(user, 'user:anything'), "Wildcard match failed for user:anything"
    assert has_permission(user, 'system:admin'), "Admin role permission check failed"
    print("Wildcard and role escalation checks passed.")

    # 5. Verify Cache Invalidation (Runtime Logic)
    # Remove admin role and check if cache is cleared via signals
    user.roles.remove(admin_role)
    # has_permission should now return False for system:admin
    assert not has_permission(user, 'system:admin'), "Cache invalidation failed"
    print("Cache invalidation signals verified.")

    print("--- RBAC Verification Success! ---")

if __name__ == "__main__":
    verify_rbac()
