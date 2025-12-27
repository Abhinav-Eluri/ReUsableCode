"""
URL configuration for payments app.
"""
from django.urls import path
from . import views

urlpatterns = [
    # Stripe config
    path('config/', views.StripeConfigView.as_view(), name='stripe-config'),
    
    # Plans
    path('plans/', views.PlanListView.as_view(), name='plan-list'),
    
    # Payment Intents (legacy)
    path('create-intent/', views.CreatePaymentIntentView.as_view(), name='create-payment-intent'),
    
    # Checkout Sessions (Stripe hosted checkout)
    path('create-checkout-session/', views.CreateCheckoutSessionView.as_view(), name='create-checkout-session'),
    
    # Subscriptions
    path('subscriptions/', views.SubscriptionListView.as_view(), name='subscription-list'),
    path('subscriptions/current/', views.SubscriptionDetailView.as_view(), name='subscription-current'),
    path('subscriptions/create/', views.SubscriptionCreateView.as_view(), name='subscription-create'),
    path('subscriptions/cancel/', views.SubscriptionCancelView.as_view(), name='subscription-cancel'),
    
    # Payment History
    path('history/', views.PaymentHistoryView.as_view(), name='payment-history'),
    
    # Webhooks
    path('webhooks/stripe/', views.StripeWebhookView.as_view(), name='stripe-webhook'),
    
    # Webhook Events Admin (Admin only)
    path('webhook-events/', views.WebhookEventListView.as_view(), name='webhook-events-list'),
    path('webhook-events/<int:pk>/', views.WebhookEventDetailView.as_view(), name='webhook-event-detail'),
    path('webhook-events/<int:pk>/replay/', views.WebhookEventReplayView.as_view(), name='webhook-event-replay'),
]

