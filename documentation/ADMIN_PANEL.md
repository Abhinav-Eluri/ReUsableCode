# Admin Panel Documentation

This dashboard allows privileged users to manage the system.

## 👥 User Management

Access: `Sidebar -> Admin -> User Management`

### Features

1.  **User Table**: View all registered users, their emails, and names.
2.  **Role Display**: See active roles for each user as highlighted badges.
3.  **Role Assignment**: Instant role reassignment via the dropdown. Changes are saved immediately to the database and invalidate the user's permission cache.

## 🔐 Security

- Access is restricted via the `AdminRoute` guard in `App.jsx`.
- Verified on the backend using `system:admin` permission check in `AdminUserListView` and `AdminUserDetailView`.

## 🚀 Performance

The panel uses **Optimistic Refetching**. When a role is changed, a success notification appears, and the table refreshes to ensure parity with the backend.
