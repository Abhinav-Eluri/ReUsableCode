from django.db.models.signals import m2m_changed, post_save, post_delete
from django.dispatch import receiver
from .models import Role, User, Permission
from .access_control import clear_permissions_cache

@receiver(m2m_changed, sender=User.roles.through)
def user_roles_changed(sender, instance, action, **kwargs):
    if action in ["post_add", "post_remove", "post_clear"]:
        if isinstance(instance, User):
            clear_permissions_cache(instance)

@receiver(m2m_changed, sender=Role.permissions.through)
def role_permissions_changed(sender, instance, action, **kwargs):
    if action in ["post_add", "post_remove", "post_clear"]:
        if isinstance(instance, Role):
            # Clear cache for all users with this role
            for user in instance.users.all():
                clear_permissions_cache(user)

@receiver(post_save, sender=Role)
@receiver(post_delete, sender=Role)
def role_metadata_changed(sender, instance, **kwargs):
    # Clear cache for all users with this role
    for user in instance.users.all():
        clear_permissions_cache(user)

@receiver(post_save, sender=Permission)
@receiver(post_delete, sender=Permission)
def permission_metadata_changed(sender, instance, **kwargs):
    # Clear cache for all users who have this permission through any role
    for role in instance.roles.all():
        for user in role.users.all():
            clear_permissions_cache(user)
