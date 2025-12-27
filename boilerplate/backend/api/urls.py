from django.urls import path
from .views import (
    MyTokenObtainPairView, 
    RegisterView, 
    UserDetailView, 
    Enable2FAView, 
    Verify2FAView, 
    Disable2FAView,
    SendVerificationEmailView,
    VerifyEmailView,
    RequestPasswordResetView,
    ResetPasswordView,
    SendMagicLinkView,
    VerifyMagicLinkView,
    SetPasswordView,
    AdminUserListView,
    AdminUserDetailView,
    AdminRoleListView,
    FileAssetViewSet,
    GlobalSearchView,
    ChangePasswordView,
    ReportIssueView,
)


from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    # Auth
    path('auth/login/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/register/', RegisterView.as_view(), name='auth_register'),
    path('auth/me/', UserDetailView.as_view(), name='auth_me'),
    
    # 2FA
    path('auth/2fa/enable/', Enable2FAView.as_view(), name='auth_2fa_enable'),
    path('auth/2fa/verify/', Verify2FAView.as_view(), name='auth_2fa_verify'),
    path('auth/2fa/disable/', Disable2FAView.as_view(), name='auth_2fa_disable'),
    
    # Email Verification
    path('auth/email/send-verification/', SendVerificationEmailView.as_view(), name='auth_send_verification'),
    path('auth/email/verify/<uuid:token>/', VerifyEmailView.as_view(), name='auth_verify_email'),
    
    # Password Reset
    path('auth/password/request-reset/', RequestPasswordResetView.as_view(), name='auth_request_password_reset'),
    path('auth/password/reset/<uuid:token>/', ResetPasswordView.as_view(), name='auth_reset_password'),
    
    # Magic Link (Passwordless)
    path('auth/magic-link/send/', SendMagicLinkView.as_view(), name='auth_send_magic_link'),
    path('auth/magic-link/verify/<uuid:token>/', VerifyMagicLinkView.as_view(), name='auth_verify_magic_link'),
    
    # Onboarding
    path('auth/onboarding/set-password/', SetPasswordView.as_view(), name='auth_set_password'),
    
    # Admin
    path('admin/users/', AdminUserListView.as_view(), name='admin_user_list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin_user_detail'),
    path('admin/roles/', AdminRoleListView.as_view(), name='admin_role_list'),
    
    # Files
    path('files/', FileAssetViewSet.as_view({'get': 'list', 'post': 'create'}), name='file_list'),
    path('files/<int:pk>/', FileAssetViewSet.as_view({'get': 'retrieve', 'delete': 'destroy'}), name='file_detail'),
    
    # Search
    path('search/', GlobalSearchView.as_view(), name='global_search'),
    # Settings / Account
    path('auth/change-password/', ChangePasswordView.as_view(), name='auth_change_password'),
    
    # Issue Reporting
    path('issues/report/', ReportIssueView.as_view(), name='report_issue'),
]


