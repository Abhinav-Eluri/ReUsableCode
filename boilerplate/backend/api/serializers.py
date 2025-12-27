from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    permissions = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'avatar', 'avatar_url', 'timezone', 'date_format', 'is_2fa_enabled', 'permissions']
        read_only_fields = ['avatar_url', 'permissions']

    def get_permissions(self, obj):
        from .access_control import get_user_permissions
        return list(get_user_permissions(obj))

    def get_avatar_url(self, obj):
        if obj.avatar:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.avatar.url)
            return obj.avatar.url
        return None


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    first_name = serializers.CharField(required=True)
    last_name = serializers.CharField(required=True)

    class Meta:
        model = User
        fields = ['email', 'password', 'first_name', 'last_name']

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name']
        )
        return user
class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        from .models import Role
        model = Role
        fields = ['id', 'name', 'description']

class AdminUserSerializer(serializers.ModelSerializer):
    roles = RoleSerializer(many=True, read_only=True)
    role_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'roles', 'role_ids', 'is_active']

    def update(self, instance, validated_data):
        role_ids = validated_data.pop('role_ids', None)
        if role_ids is not None:
            from .models import Role
            roles = Role.objects.filter(id__in=role_ids)
            instance.roles.set(roles)
        return super().update(instance, validated_data)

class FileAssetSerializer(serializers.ModelSerializer):
    class Meta:
        from .models import FileAsset
        model = FileAsset
        fields = ['id', 'file', 'file_name', 'file_type', 'file_size', 'is_image', 'created_at']
        read_only_fields = ['file_name', 'file_type', 'file_size', 'is_image', 'created_at']

    def validate_file(self, value):
        # File size limit: 10MB
        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError("File size cannot exceed 10MB.")
        
        # Allowed file types
        allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
        if value.content_type not in allowed_types:
            raise serializers.ValidationError(f"File type {value.content_type} is not allowed.")
            
        return value

    def create(self, validated_data):
        file_obj = validated_data['file']
        validated_data['file_name'] = file_obj.name
        validated_data['file_type'] = file_obj.content_type
        validated_data['file_size'] = file_obj.size
        validated_data['is_image'] = file_obj.content_type.startswith('image/')
        return super().create(validated_data)


class IssueReportSerializer(serializers.ModelSerializer):
    class Meta:
        from .models import IssueReport
        model = IssueReport
        fields = ['id', 'title', 'description', 'category', 'status', 'screenshot', 'created_at']
        read_only_fields = ['status', 'created_at']

    def validate_screenshot(self, value):
        if value:
            # File size limit: 5MB for screenshots
            if value.size > 5 * 1024 * 1024:
                raise serializers.ValidationError("Screenshot size cannot exceed 5MB.")
            
            # Only allow image types
            allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
            if value.content_type not in allowed_types:
                raise serializers.ValidationError(f"File type {value.content_type} is not allowed. Only images are accepted.")
        return value
