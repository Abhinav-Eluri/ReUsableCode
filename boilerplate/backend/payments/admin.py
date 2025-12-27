from django.contrib import admin
from .models import Plan, Subscription, Payment


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ['name', 'price', 'currency', 'interval', 'is_active', 'is_highlighted']
    list_filter = ['is_active', 'interval']
    search_fields = ['name', 'stripe_price_id']
    ordering = ['sort_order', 'price']


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ['user', 'plan', 'status', 'current_period_end', 'cancel_at_period_end']
    list_filter = ['status', 'plan']
    search_fields = ['user__email', 'stripe_subscription_id']
    raw_id_fields = ['user', 'plan']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['user', 'amount', 'currency', 'status', 'created_at']
    list_filter = ['status', 'currency']
    search_fields = ['user__email', 'stripe_payment_intent_id']
    raw_id_fields = ['user', 'subscription']
    readonly_fields = ['stripe_payment_intent_id', 'stripe_invoice_id']
