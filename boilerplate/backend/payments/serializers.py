"""
Serializers for payment-related models.
"""
from rest_framework import serializers
from .models import Plan, Subscription, Payment, WebhookEvent



class PlanSerializer(serializers.ModelSerializer):
    """Serializer for Plan model."""
    
    class Meta:
        model = Plan
        fields = [
            'id',
            'stripe_price_id',
            'name',
            'description',
            'price',
            'currency',
            'interval',
            'features',
            'is_active',
            'is_highlighted',
            'button_text',
            'trial_days',
        ]
        read_only_fields = ['id', 'stripe_price_id']


class SubscriptionSerializer(serializers.ModelSerializer):
    """Serializer for Subscription model."""
    plan = PlanSerializer(read_only=True)
    plan_id = serializers.IntegerField(write_only=True, required=False)
    
    class Meta:
        model = Subscription
        fields = [
            'id',
            'plan',
            'plan_id',
            'stripe_subscription_id',
            'status',
            'current_period_start',
            'current_period_end',
            'cancel_at_period_end',
            'canceled_at',
            'created_at',
        ]
        read_only_fields = [
            'id', 
            'stripe_subscription_id', 
            'status',
            'current_period_start',
            'current_period_end',
            'canceled_at',
            'created_at',
        ]


class PaymentSerializer(serializers.ModelSerializer):
    """Serializer for Payment model."""
    
    class Meta:
        model = Payment
        fields = [
            'id',
            'stripe_payment_intent_id',
            'amount',
            'currency',
            'status',
            'description',
            'receipt_url',
            'created_at',
        ]
        read_only_fields = fields


class CreatePaymentIntentSerializer(serializers.Serializer):
    """Serializer for creating a PaymentIntent."""
    plan_id = serializers.IntegerField(required=True)
    
    def validate_plan_id(self, value):
        try:
            plan = Plan.objects.get(id=value, is_active=True)
        except Plan.DoesNotExist:
            raise serializers.ValidationError("Plan not found or inactive.")
        return value


class SubscriptionCreateSerializer(serializers.Serializer):
    """Serializer for creating a subscription."""
    plan_id = serializers.IntegerField(required=True)
    payment_method_id = serializers.CharField(required=True)
    
    def validate_plan_id(self, value):
        try:
            plan = Plan.objects.get(id=value, is_active=True)
        except Plan.DoesNotExist:
            raise serializers.ValidationError("Plan not found or inactive.")
        return value


class WebhookEventSerializer(serializers.ModelSerializer):
    """Serializer for WebhookEvent model."""
    
    class Meta:
        model = WebhookEvent
        fields = [
            'id',
            'stripe_event_id',
            'event_type',
            'payload',
            'status',
            'error_message',
            'processed_at',
            'created_at',
            'replay_count',
        ]
        read_only_fields = fields

