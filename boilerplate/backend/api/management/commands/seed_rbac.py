from django.core.management.base import BaseCommand
from api.models import Role, Permission

class Command(BaseCommand):
    help = 'Seeds initial roles and permissions for RBAC'

    def handle(self, *args, **options):
        # Define permissions
        permissions_data = [
            # User permissions
            {'name': 'user:read', 'resource': 'user', 'action': 'read', 'description': 'Can view user profiles'},
            {'name': 'user:write', 'resource': 'user', 'action': 'update', 'description': 'Can edit user profiles'},
            {'name': 'user:*', 'resource': 'user', 'action': '*', 'description': 'Full access to user resources'},
            
            # System permissions
            {'name': 'system:admin', 'resource': 'system', 'action': 'admin', 'description': 'Full system administration access'},
            
            # Feature permissions (example)
            {'name': 'dashboard:read', 'resource': 'dashboard', 'action': 'read', 'description': 'Can view dashboard'},
            {'name': 'settings:read', 'resource': 'settings', 'action': 'read', 'description': 'Can view settings'},
            {'name': 'settings:write', 'resource': 'settings', 'action': 'update', 'description': 'Can change settings'},
        ]

        # Create permissions
        perms_map = {}
        for p_data in permissions_data:
            perm, created = Permission.objects.get_or_create(
                name=p_data['name'],
                defaults={
                    'resource': p_data['resource'],
                    'action': p_data['action'],
                    'description': p_data['description']
                }
            )
            perms_map[p_data['name']] = perm
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created permission: {perm.name}'))

        # Define roles
        roles_data = [
            {
                'name': 'Admin',
                'description': 'Full system access',
                'permissions': ['user:*', 'system:admin', 'dashboard:read', 'settings:read', 'settings:write']
            },
            {
                'name': 'User',
                'description': 'Standard user access',
                'permissions': ['user:read', 'user:write', 'dashboard:read', 'settings:read']
            },
            {
                'name': 'Guest',
                'description': 'Read-only access',
                'permissions': ['dashboard:read']
            }
        ]

        # Create roles and assign permissions
        for r_data in roles_data:
            role, created = Role.objects.get_or_create(
                name=r_data['name'],
                defaults={'description': r_data['description']}
            )
            
            # Clear and set permissions
            role.permissions.set([perms_map[p_name] for p_name in r_data['permissions']])
            
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created role: {role.name}'))
            else:
                self.stdout.write(self.style.SUCCESS(f'Updated role: {role.name}'))

        self.stdout.write(self.style.SUCCESS('Successfully seeded RBAC data'))
