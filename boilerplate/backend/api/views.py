import io
import base64
import pyotp
import qrcode
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.conf import settings
from django.utils.decorators import method_decorator
from django_ratelimit.decorators import ratelimit
from .serializers import RegisterSerializer, UserSerializer
from .models import EmailVerificationToken, PasswordResetToken, MagicLinkToken

User = get_user_model()

# --- Custom JWT Serializer ---
class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['is_2fa_enabled'] = user.is_2fa_enabled
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        
        # If 2FA is enabled, don't issue tokens yet. Require OTP.
        if self.user.is_2fa_enabled:
            return {
                'requires_2fa': True,
                'user_id': self.user.id,
                'message': 'OTP required'
            }
        return data

class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

    @method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True))
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

# --- 2FA Views ---
class Enable2FAView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.totp_secret:
            return Response({'error': '2FA is already set up. Disable it first.'}, status=status.HTTP_400_BAD_REQUEST)
        
        secret = pyotp.random_base32()
        user.totp_secret = secret
        user.save()
        
        totp = pyotp.TOTP(secret)
        provisioning_uri = totp.provisioning_uri(name=user.email, issuer_name="MyApp")
        
        # Generate QR code
        img = qrcode.make(provisioning_uri)
        buffered = io.BytesIO()
        img.save(buffered, format="PNG")
        qr_code_base64 = base64.b64encode(buffered.getvalue()).decode()
        
        return Response({
            'secret': secret,
            'qr_code': f"data:image/png;base64,{qr_code_base64}",
            'message': 'Scan the QR code with your authenticator app. Then verify with the OTP.'
        })

class Verify2FAView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        user_id = request.data.get('user_id')
        otp = request.data.get('otp')
        
        if not user_id or not otp:
            return Response({'error': 'user_id and otp are required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        
        if not user.totp_secret:
            return Response({'error': '2FA is not set up for this user'}, status=status.HTTP_400_BAD_REQUEST)
        
        totp = pyotp.TOTP(user.totp_secret)
        if totp.verify(otp):
            user.is_2fa_enabled = True
            user.save()
            # Issue tokens
            refresh = RefreshToken.for_user(user)
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            })
        else:
            return Response({'error': 'Invalid OTP'}, status=status.HTTP_400_BAD_REQUEST)

class Disable2FAView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        user.is_2fa_enabled = False
        user.totp_secret = None
        user.save()
        return Response({'message': '2FA disabled successfully'})

# --- Registration View ---
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer

    def perform_create(self, serializer):
        user = serializer.save()
        
        # Assign default 'User' role
        try:
            from .models import Role
            user_role = Role.objects.get(name='User')
            user.roles.add(user_role)
        except Role.DoesNotExist:
            pass

        # Send verification email
        token = EmailVerificationToken.objects.create(user=user)
        verification_link = f"{settings.FRONTEND_URL}/verify-email/{token.token}"
        send_mail(
            subject="Verify your email",
            message=f"Click here to verify your email: {verification_link}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )

# --- Email Verification ---
class SendVerificationEmailView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.is_email_verified:
            return Response({'message': 'Email is already verified'}, status=status.HTTP_400_BAD_REQUEST)
        
        EmailVerificationToken.objects.filter(user=user).delete()
        token = EmailVerificationToken.objects.create(user=user)
        verification_link = f"{settings.FRONTEND_URL}/verify-email/{token.token}"
        send_mail(
            subject="Verify your email",
            message=f"Click here to verify your email: {verification_link}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )
        return Response({'message': 'Verification email sent'})

class VerifyEmailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, token):
        try:
            verification_token = EmailVerificationToken.objects.get(token=token)
        except EmailVerificationToken.DoesNotExist:
            return Response({'error': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)
        
        if not verification_token.is_valid():
            return Response({'error': 'Token has expired'}, status=status.HTTP_400_BAD_REQUEST)
        
        user = verification_token.user
        user.is_email_verified = True
        user.save()
        verification_token.delete()
        return Response({'message': 'Email verified successfully'})

# --- Password Reset ---
class RequestPasswordResetView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'message': 'If this email exists, a reset link has been sent.'})
        
        PasswordResetToken.objects.filter(user=user).delete()
        token = PasswordResetToken.objects.create(user=user)
        reset_link = f"{settings.FRONTEND_URL}/reset-password/{token.token}"
        send_mail(
            subject="Reset your password",
            message=f"Click here to reset your password: {reset_link}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )
        return Response({'message': 'If this email exists, a reset link has been sent.'})

class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, token):
        new_password = request.data.get('password')
        if not new_password:
            return Response({'error': 'Password is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            reset_token = PasswordResetToken.objects.get(token=token)
        except PasswordResetToken.DoesNotExist:
            return Response({'error': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)
        
        if not reset_token.is_valid():
            return Response({'error': 'Token has expired'}, status=status.HTTP_400_BAD_REQUEST)
        
        user = reset_token.user
        user.set_password(new_password)
        user.save()
        reset_token.delete()
        return Response({'message': 'Password reset successfully'})

# --- User Detail ---
class UserDetailView(APIView):
    permission_classes = [IsAuthenticated]
    required_permission = 'user:read'

    def get_permissions(self):
        from .permissions import HasRBACPermission
        if self.request.method == 'PATCH':
            self.required_permission = 'user:write'
        else:
            self.required_permission = 'user:read'
        return [IsAuthenticated(), HasRBACPermission()]

    def get(self, request):
        serializer = UserSerializer(request.user, context={'request': request})
        return Response(serializer.data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# --- Magic Link (Passwordless) Login ---
class SendMagicLinkView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Delete any existing magic link tokens for this email
        MagicLinkToken.objects.filter(email=email).delete()
        
        # Create new token
        token = MagicLinkToken.objects.create(email=email)
        magic_link = f"{settings.FRONTEND_URL}/magic-login/{token.token}"
        
        html_message = f'''
        <html>
        <body>
            <p>Click the button below to log in:</p>
            <p><a href="{magic_link}" style="display:inline-block;padding:12px 24px;background-color:#0070f3;color:white;text-decoration:none;border-radius:6px;">Log In</a></p>
            <p>Or copy this link: {magic_link}</p>
            <p>This link expires in 15 minutes.</p>
        </body>
        </html>
        '''
        
        send_mail(
            subject="Your Magic Login Link",
            message=f"Click here to log in: {magic_link}\n\nThis link expires in 15 minutes.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            html_message=html_message,
            fail_silently=True,
        )
        
        return Response({'message': 'If this email exists, a magic link has been sent.'})


class VerifyMagicLinkView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, token):
        try:
            magic_token = MagicLinkToken.objects.get(token=token)
        except MagicLinkToken.DoesNotExist:
            return Response({'error': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)
        
        if not magic_token.is_valid():
            return Response({'error': 'Token has expired'}, status=status.HTTP_400_BAD_REQUEST)
        
        email = magic_token.email
        
        # Get or create user
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'username': email,
                'is_email_verified': True,
            }
        )
        
        if created:
            # Set unusable password for new magic link users
            user.set_unusable_password()
            
            # Assign default 'User' role
            try:
                from .models import Role
                user_role = Role.objects.get(name='User')
                user.roles.add(user_role)
            except Role.DoesNotExist:
                pass
                
            user.save()
        
        # Delete the token
        magic_token.delete()
        
        # If user has 2FA enabled, don't issue tokens yet
        if user.is_2fa_enabled:
            return Response({
                'requires_2fa': True,
                'user_id': user.id,
                'message': 'OTP required'
            })
        
        # Issue tokens
        refresh = RefreshToken.for_user(user)
        # New magic link users need to set a password
        needs_password_setup = not user.has_usable_password()
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'needs_password_setup': needs_password_setup,
        })

# --- Onboarding (Set Password) ---
class SetPasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        password = request.data.get('password')
        first_name = request.data.get('first_name')
        last_name = request.data.get('last_name')
        
        if not password:
            return Response({'error': 'Password is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(password)
        if first_name:
            user.first_name = first_name
        if last_name:
            user.last_name = last_name
        user.needs_onboarding = False
        user.save()
        
        return Response({'message': 'Password set successfully'})

class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')

        if not old_password or not new_password:
            return Response({'error': 'Both old and new passwords are required'}, status=status.HTTP_400_BAD_REQUEST)

        if not user.check_password(old_password):
            return Response({'error': 'Incorrect old password'}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save()
        return Response({'message': 'Password changed successfully'})


# --- Admin Views ---
from .permissions import HasRBACPermission
from .serializers import AdminUserSerializer, RoleSerializer
from .models import Role

class AdminUserListView(generics.ListAPIView):
    queryset = User.objects.all().order_by('-id')
    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, HasRBACPermission]
    required_permission = 'system:admin'

class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = User.objects.all()
    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, HasRBACPermission]
    required_permission = 'system:admin'

class AdminRoleListView(generics.ListAPIView):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    permission_classes = [IsAuthenticated, HasRBACPermission]
    required_permission = 'system:admin'

# --- File Management ---
from rest_framework import viewsets
from .serializers import FileAssetSerializer
from .models import FileAsset

class FileAssetViewSet(viewsets.ModelViewSet):
    serializer_class = FileAssetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return FileAsset.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

# --- Global Search ---
from django.db.models import Q

class GlobalSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = request.query_params.get('q', '')
        if not query:
            return Response({'results': []})

        results = []

        # Search Files
        files = FileAsset.objects.filter(
            user=request.user
        ).filter(
            Q(file_name__icontains=query) | Q(file_type__icontains=query)
        )[:5]
        
        for f in files:
            results.append({
                'type': 'file',
                'id': f.id,
                'title': f.file_name,
                'subtitle': f.file_type,
                'url': f.file.url if f.file else '',
                'is_image': f.is_image
            })

        # Add other models here (e.g., Users if admin)
        if request.user.roles.filter(name='Admin').exists():
            users = User.objects.filter(
                Q(email__icontains=query) | Q(first_name__icontains=query) | Q(last_name__icontains=query)
            )[:5]
            for u in users:
                results.append({
                    'type': 'user',
                    'id': u.id,
                    'title': f"{u.first_name} {u.last_name}",
                    'subtitle': u.email,
                    'url': f"/admin/users/{u.id}"
                })

        return Response({'results': results})


# --- Issue Reporting ---
from rest_framework.parsers import MultiPartParser, FormParser
from .serializers import IssueReportSerializer

class ReportIssueView(generics.CreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = IssueReportSerializer
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)
        response.data['message'] = 'Issue reported successfully. Thank you for your feedback!'
        return response
