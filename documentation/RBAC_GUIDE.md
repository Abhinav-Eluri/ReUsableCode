# RBAC System Documentation

This document explains the Role-Based Access Control (RBAC) system implemented in this platform.

## 🏗️ Architecture Overview

The system uses a **Resource-Action** model (`resource:action`) to define highly granular permissions.

### Core Data Models

1.  **Permission**: Individual access tokens (e.g., `user:read`, `settings:write`, `user:*`).
2.  **Role**: Groups of permissions (e.g., `Admin`, `Member`, `Guest`).
3.  **User**: Assigned one or more Roles.

---

## 🔐 Backend Implementation (Django)

### 1. Permission Evaluation

Located in `api/access_control.py`.

- `has_permission(user, permission_string)`: Checks if a user has access.
- **Wildcard Support**: `user:*` grants access to `user:read`, `user:delete`, etc.
- **Caching**: Permissions are cached in the memory layer for 1 hour to ensure O(1) performance during request cycles.

### 2. Enforcement

- **Middleware/Security**: Use `HasRBACPermission` in your DRF views.
- **Example**:
  ```python
  class MyView(APIView):
      required_permission = 'resource:action'
      permission_classes = [IsAuthenticated, HasRBACPermission]
  ```

### 3. Signals

Located in `api/signals.py`.
Automated cache invalidation whenever:

- A user's role changes.
- A role's permissions change.
- A permission is deleted or modified.

---

## 💻 Frontend Implementation (React)

### 1. `usePermissions` Hook

Located in `src/hooks/usePermissions.js`.

```javascript
const { hasPermission } = usePermissions();
if (hasPermission('user:write')) { ... }
```

### 2. `RBACWrapper` Component

Located in `src/components/RBACWrapper.jsx`.
Declarative way to show/hide UI elements.

```jsx
<RBACWrapper permission="system:admin" fallback={<p>No Access</p>}>
  <AdminPanel />
</RBACWrapper>
```

---

## 🛡️ Admin Panel

Access via `/admin/users` (visible only to users with `system:admin` permission).
Provides:

- User list with current roles.
- Real-time role reassignment via dropdown.

---

## 🛠️ Setup & Maintenance

### Seeding Initial Roles

Run the management command to reset/initialize default roles:

```bash
python manage.py seed_rbac
```

### Verification

Run the diagnostic script:

```bash
python verify_rbac.py
```
