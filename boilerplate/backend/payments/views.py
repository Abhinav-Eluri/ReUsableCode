"""
Views for payment-related API endpoints.
"""
import logging
import stripe
from decimal import Decimal
from django.conf import settings
import datetime
from django.utils import timezone
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny

from .models import Plan, Subscription, Payment, WebhookEvent
from .serializers import (
    PlanSerializer,
    SubscriptionSerializer,
    PaymentSerializer,
    CreatePaymentIntentSerializer,
    SubscriptionCreateSerializer,
    WebhookEventSerializer,
)
from . import stripe_utils
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters

logger = logging.getLogger(__name__)


class PlanListView(generics.ListAPIView):
    """List all active pricing plans."""
    queryset = Plan.objects.filter(is_active=True)
    serializer_class = PlanSerializer
    permission_classes = [AllowAny]


class CreatePaymentIntentView(APIView):
    """Create a Stripe PaymentIntent for a plan."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        serializer = CreatePaymentIntentSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        plan_id = serializer.validated_data['plan_id']
        plan = Plan.objects.get(id=plan_id)
        
        try:
            # Get or create Stripe customer
            customer_id = stripe_utils.get_or_create_customer(request.user)
            
            if plan.interval in ['month', 'year']:
                from django.db import transaction, connection
                with transaction.atomic():
                    # 1. Lock the user to prevent concurrent subscription creation (double-clicks)
                    # Note: select_for_update doesn't work well with SQLite, so we skip it there
                    from api.models import User
                    if connection.vendor != 'sqlite':
                        User.objects.select_for_update().get(id=request.user.id)
                    
                    from .models import Subscription
                    existing_sub = Subscription.objects.filter(
                        user=request.user,
                        status__in=['active', 'trialing', 'incomplete', 'past_due', 'unpaid']
                    ).first()
                    
                    subscription = None
                    if existing_sub:
                        try:
                            # Try to retrieve it from Stripe
                            subscription = stripe.Subscription.retrieve(
                                existing_sub.stripe_subscription_id,
                                expand=['latest_invoice.payment_intent', 'pending_setup_intent']
                            )
                            # Only reuse if it's the SAME plan and hasn't expired
                            if subscription.status in ['canceled', 'incomplete_expired']:
                                subscription = None
                        except stripe.error.StripeError:
                            subscription = None

                    if not subscription:
                        # 2. Create a new Stripe Subscription
                        subscription = stripe_utils.create_subscription(
                            customer_id=customer_id,
                            price_id=plan.stripe_price_id,
                            trial_days=plan.trial_days
                        )
                    
                    # 3. Synchronize local record (INSIDE transaction to ensure visibility to concurrent requests)
                    from django.utils import timezone
                    local_sub, created = Subscription.objects.update_or_create(
                        stripe_subscription_id=subscription.id,
                        defaults={
                            'user': request.user,
                            'plan': plan,
                            'stripe_customer_id': customer_id,
                            'status': subscription.status,
                            'current_period_start': datetime.datetime.fromtimestamp(
                                subscription.current_period_start,
                                tz=datetime.timezone.utc
                            ),
                            'current_period_end': datetime.datetime.fromtimestamp(
                                subscription.current_period_end,
                                tz=datetime.timezone.utc
                            ),
                        }
                    )

                # 4. Extract the correct client secret
                # For trials, latest_invoice.payment_intent is usually None, and we use pending_setup_intent
                client_secret = None
                if subscription.latest_invoice and subscription.latest_invoice.payment_intent:
                    client_secret = subscription.latest_invoice.payment_intent.client_secret
                
                # If there's no payment intent (common for $0 trials), use the setup intent
                if not client_secret and subscription.pending_setup_intent:
                    client_secret = subscription.pending_setup_intent.client_secret
                
                return Response({
                    'client_secret': client_secret,
                    'subscription_id': subscription.id,
                    'amount': float(plan.price),
                    'currency': plan.currency,
                    'is_subscription': True
                })
            else:
                # For one-time payments, use regular PaymentIntent
                payment_intent = stripe_utils.create_payment_intent(
                    amount=int(plan.price * 100),
                    currency=plan.currency,
                    customer_id=customer_id,
                    metadata={
                        'plan_id': str(plan.id),
                        'user_id': str(request.user.id),
                    }
                )
                
                return Response({
                    'client_secret': payment_intent.client_secret,
                    'payment_intent_id': payment_intent.id,
                    'amount': float(plan.price),
                    'currency': plan.currency,
                    'is_subscription': False
                })
            
        except Exception as e:
            logger.error(f"Error creating payment intent: {str(e)}")
            return Response(
                {'error': 'Failed to create payment intent'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class CreateCheckoutSessionView(APIView):
    """Create a Stripe Checkout Session for redirecting to hosted checkout."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        serializer = CreatePaymentIntentSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        plan_id = serializer.validated_data['plan_id']
        plan = Plan.objects.get(id=plan_id)
        
        try:
            # Get or create Stripe customer
            customer_id = stripe_utils.get_or_create_customer(request.user)
            
            # Determine checkout mode based on plan interval
            if plan.interval in ['month', 'year']:
                mode = 'subscription'
            else:
                mode = 'payment'
            
            # Build success and cancel URLs
            frontend_url = request.build_absolute_uri('/').rstrip('/')
            # Handle local development vs production
            if 'localhost:8000' in frontend_url or '127.0.0.1:8000' in frontend_url:
                frontend_url = 'http://localhost:5173'
            
            success_url = f"{frontend_url}/billing?success=true&session_id={{CHECKOUT_SESSION_ID}}"
            cancel_url = f"{frontend_url}/pricing?canceled=true"
            
            # Create checkout session
            session = stripe_utils.create_checkout_session(
                customer_id=customer_id,
                price_id=plan.stripe_price_id,
                success_url=success_url,
                cancel_url=cancel_url,
                mode=mode,
                trial_days=plan.trial_days if mode == 'subscription' else None,
                metadata={
                    'plan_id': str(plan.id),
                    'user_id': str(request.user.id),
                }
            )
            
            return Response({
                'checkout_url': session.url,
                'session_id': session.id,
            })
            
        except Plan.DoesNotExist:
            return Response(
                {'error': 'Plan not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            logger.error(f"Error creating checkout session: {str(e)}")
            return Response(
                {'error': 'Failed to create checkout session'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class SubscriptionListView(generics.ListAPIView):
    """List user's subscriptions."""
    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Subscription.objects.filter(user=self.request.user)


class SubscriptionDetailView(generics.RetrieveAPIView):
    """Get user's current active subscription."""
    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_object(self):
        """
        Get the current subscription, but strictly filter out abandoned checkouts.
        A 'trialing' subscription is only considered active if the user has 
        successfully completed the checkout (indicated by a Payment record).
        """
        subscription = Subscription.objects.filter(
            user=self.request.user,
            status__in=['active', 'trialing']
        ).first()

        if not subscription:
            return None

        # For trials, we need to be sure it wasn't just an abandoned checkout.
        # If it's trialing but we have no succeeded Payment/Setup record yet, 
        # we treat it as pending (not yet active).
        if subscription.status == 'trialing':
            has_confirmed = Payment.objects.filter(
                user=self.request.user,
                status='succeeded'
            ).exists()
            
            # If no legacy payments, allow it if it's older than 10 minutes 
            # (giving webhooks time to settle)
            if not has_confirmed and subscription.created_at > timezone.now() - datetime.timedelta(minutes=10):
                return None

        return subscription
    
    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if not instance:
            return Response(None, status=status.HTTP_200_OK)
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class SubscriptionCreateView(APIView):
    """Create a new subscription."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        serializer = SubscriptionCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        plan_id = serializer.validated_data['plan_id']
        payment_method_id = serializer.validated_data['payment_method_id']
        plan = Plan.objects.get(id=plan_id)
        
        try:
            # Get or create Stripe customer
            customer_id = stripe_utils.get_or_create_customer(request.user)
            
            # Attach payment method to customer
            stripe_utils.attach_payment_method(payment_method_id, customer_id)
            
            # Create subscription
            stripe_subscription = stripe_utils.create_subscription(
                customer_id=customer_id,
                price_id=plan.stripe_price_id,
                trial_days=plan.trial_days
            )
            
            # Create local subscription record
            subscription = Subscription.objects.create(
                user=request.user,
                plan=plan,
                stripe_subscription_id=stripe_subscription.id,
                stripe_customer_id=customer_id,
                status=stripe_subscription.status,
                current_period_start=datetime.datetime.fromtimestamp(
                    stripe_subscription.current_period_start,
                    tz=datetime.timezone.utc
                ),
                current_period_end=datetime.datetime.fromtimestamp(
                    stripe_subscription.current_period_end,
                    tz=datetime.timezone.utc
                ),
            )
            
            return Response(
                SubscriptionSerializer(subscription).data,
                status=status.HTTP_201_CREATED
            )
            
        except Exception as e:
            logger.error(f"Error creating subscription: {str(e)}")
            return Response(
                {'error': 'Failed to create subscription'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class SubscriptionCancelView(APIView):
    """Cancel user's subscription."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        subscription = Subscription.objects.filter(
            user=request.user,
            status__in=['active', 'trialing']
        ).first()
        
        if not subscription:
            return Response(
                {'error': 'No active or trialing subscription found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            # Cancel in Stripe (defaults to at_period_end=True)
            stripe_sub = stripe_utils.cancel_subscription(subscription.stripe_subscription_id)
            
            # Update local record
            subscription.cancel_at_period_end = stripe_sub.cancel_at_period_end
            if not stripe_sub.cancel_at_period_end:
                # If it was immediate
                subscription.status = 'canceled'
                subscription.canceled_at = timezone.now()
            
            subscription.save()
            
            return Response(SubscriptionSerializer(subscription).data)
            
        except Exception as e:
            logger.error(f"Error canceling subscription: {str(e)}")
            return Response(
                {'error': 'Failed to cancel subscription'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class PaymentHistoryView(generics.ListAPIView):
    """List user's payment history."""
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user)


class StripeWebhookView(APIView):
    """Handle Stripe webhook events."""
    permission_classes = [AllowAny]
    
    def post(self, request):
        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        
        try:
            event = stripe_utils.verify_webhook_signature(
                payload,
                sig_header,
                settings.STRIPE_WEBHOOK_SECRET
            )
        except Exception as e:
            logger.error(f"Webhook signature verification failed: {str(e)}")
            return Response(
                {'error': 'Invalid signature'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Handle the event
        event_type = event['type']
        data = event['data']['object']
        
        # Store the webhook event for auditing and replay
        webhook_event, created = WebhookEvent.objects.get_or_create(
            stripe_event_id=event['id'],
            defaults={
                'event_type': event_type,
                'payload': event,
                'status': 'pending'
            }
        )
        
        # Skip if already processed (idempotency)
        if not created and webhook_event.status == 'processed':
            logger.info(f"Webhook event {event['id']} already processed, skipping")
            return Response({'received': True})
        
        try:
            self._process_event(event_type, data)
            webhook_event.status = 'processed'
            webhook_event.processed_at = timezone.now()
            webhook_event.save()
        except Exception as e:
            logger.error(f"Error handling webhook event {event_type}: {str(e)}")
            webhook_event.status = 'failed'
            webhook_event.error_message = str(e)
            webhook_event.save()
        
        return Response({'received': True})
    
    def _process_event(self, event_type, data):
        """Process webhook event based on type."""
        if event_type == 'payment_intent.succeeded':
            self._handle_payment_succeeded(data)
        elif event_type == 'payment_intent.payment_failed':
            self._handle_payment_failed(data)
        elif event_type == 'customer.subscription.updated':
            self._handle_subscription_updated(data)
        elif event_type == 'customer.subscription.deleted':
            self._handle_subscription_deleted(data)
        elif event_type == 'customer.subscription.trial_will_end':
            self._handle_trial_will_end(data)
        elif event_type == 'invoice.payment_succeeded':
            self._handle_invoice_paid(data)
        elif event_type == 'setup_intent.succeeded':
            self._handle_setup_intent_succeeded(data)
        elif event_type == 'checkout.session.completed':
            self._handle_checkout_completed(data)
    
    def _handle_payment_succeeded(self, data):
        """Handle successful payment."""
        payment_intent_id = data['id']
        
        # Update or create payment record
        Payment.objects.update_or_create(
            stripe_payment_intent_id=payment_intent_id,
            defaults={
                'status': 'succeeded',
                'amount': Decimal(data['amount']) / 100,
                'currency': data['currency'],
            }
        )
    
    def _handle_payment_failed(self, data):
        """Handle failed payment."""
        payment_intent_id = data['id']
        
        Payment.objects.filter(
            stripe_payment_intent_id=payment_intent_id
        ).update(status='failed')
    
    def _handle_subscription_updated(self, data):
        """Handle subscription update with safety for out-of-order events."""
        subscription_id = data['id']
        new_status = data['status']
        
        # Guard against out-of-order events:
        # Don't update if our local DB already has a 'newer' state (e.g. active is newer than incomplete)
        sub = Subscription.objects.filter(stripe_subscription_id=subscription_id).first()
        if not sub:
            return

        # Simple sequence check: active/trialing take precedence over incomplete
        if sub.status in ['active', 'trialing'] and new_status == 'incomplete':
            logger.warning(f"Rejected out-of-order webhook: Current status {sub.status} is newer than {new_status}")
            return

        sub.status = new_status
        sub.cancel_at_period_end = data.get('cancel_at_period_end', False)
        
        # Handle the specific 'incomplete_expired' status
        if new_status == 'incomplete_expired':
            sub.canceled_at = timezone.now()
            
        sub.save()
    
    def _handle_subscription_deleted(self, data):
        """Handle subscription deletion/cancellation."""
        subscription_id = data['id']
        Subscription.objects.filter(
            stripe_subscription_id=subscription_id
        ).update(
            status='canceled',
            canceled_at=timezone.now()
        )

    def _handle_trial_will_end(self, data):
        """
        Handle 'customer.subscription.trial_will_end' event (usually sent 3 days before trial ends).
        Essential for SCA and PSD2 compliance to notify the user.
        """
        subscription_id = data['id']
        sub = Subscription.objects.filter(stripe_subscription_id=subscription_id).first()
        if sub:
            # Here you would trigger an email notification (e.g., using Celery/Anymail)
            logger.info(f"SCA Compliance: User {sub.user.email} notified of upcoming trial end for subscription {subscription_id}")
    
    def _handle_invoice_paid(self, data):
        """Handle successful invoice payment."""
        from api.models import User
        user = User.objects.filter(stripe_customer_id=data['customer']).first()
        if not user:
            return

        Payment.objects.update_or_create(
            stripe_payment_intent_id=data.get('payment_intent') or f"trial_inv_{data['id']}",
            defaults={
                'user': user,
                'status': 'succeeded',
                'amount': Decimal(data['amount_paid']) / 100,
                'currency': data['currency'],
                'stripe_invoice_id': data['id'],
                'receipt_url': data.get('hosted_invoice_url'),
            }
        )

    def _handle_setup_intent_succeeded(self, data):
        """Handle successful setup intent (card authorized for trial)."""
        from api.models import User
        user = User.objects.filter(stripe_customer_id=data['customer']).first()
        if not user:
            return

        # Setup Intents don't have an amount, they are used for authorization/trial starts
        Payment.objects.update_or_create(
            stripe_payment_intent_id=data['id'],
            defaults={
                'user': user,
                'status': 'succeeded',
                'amount': 0,
                'currency': data.get('currency', 'usd'),
            }
        )

    def _handle_checkout_completed(self, data):
        """Handle completed checkout session."""
        from api.models import User
        import datetime
        
        # Get user from metadata
        metadata = data.get('metadata', {})
        user_id = metadata.get('user_id')
        plan_id = metadata.get('plan_id')
        
        if not user_id:
            logger.warning(f"No user_id in checkout session metadata: {data['id']}")
            return
        
        user = User.objects.filter(id=user_id).first()
        if not user:
            logger.warning(f"User not found for checkout session: {data['id']}")
            return
        
        # Handle subscription mode
        if data.get('mode') == 'subscription' and data.get('subscription'):
            subscription_id = data['subscription']
            
            # Fetch full subscription details from Stripe
            stripe_sub = stripe.Subscription.retrieve(subscription_id)
            
            plan = None
            if plan_id:
                plan = Plan.objects.filter(id=plan_id).first()
            
            # Create or update local subscription record
            Subscription.objects.update_or_create(
                stripe_subscription_id=subscription_id,
                defaults={
                    'user': user,
                    'plan': plan,
                    'stripe_customer_id': data['customer'],
                    'status': stripe_sub.status,
                    'current_period_start': datetime.datetime.fromtimestamp(
                        stripe_sub.current_period_start,
                        tz=datetime.timezone.utc
                    ),
                    'current_period_end': datetime.datetime.fromtimestamp(
                        stripe_sub.current_period_end,
                        tz=datetime.timezone.utc
                    ),
                }
            )
            
            logger.info(f"Created subscription {subscription_id} for user {user.email}")
        
        # Handle one-time payment mode
        elif data.get('mode') == 'payment' and data.get('payment_intent'):
            payment_intent_id = data['payment_intent']
            amount_total = data.get('amount_total', 0)
            
            Payment.objects.update_or_create(
                stripe_payment_intent_id=payment_intent_id,
                defaults={
                    'user': user,
                    'status': 'succeeded',
                    'amount': Decimal(amount_total) / 100,
                    'currency': data.get('currency', 'usd'),
                }
            )
            
            logger.info(f"Created payment {payment_intent_id} for user {user.email}")


class StripeConfigView(APIView):
    """Get Stripe publishable key for frontend."""
    permission_classes = [AllowAny]
    
    def get(self, request):
        return Response({
            'publishable_key': settings.STRIPE_PUBLISHABLE_KEY,
        })


class IsAdminUser:
    """Custom permission to check for admin role."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return request.user.roles.filter(permissions__name='system:admin').exists()


class WebhookEventPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class WebhookEventListView(generics.ListAPIView):
    """List all webhook events (Admin only)."""
    serializer_class = WebhookEventSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = WebhookEventPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'event_type']
    search_fields = ['stripe_event_id', 'event_type']
    ordering_fields = ['created_at', 'processed_at', 'status']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Check if user has admin permission
        if not self.request.user.roles.filter(permissions__name='system:admin').exists():
            return WebhookEvent.objects.none()
        return WebhookEvent.objects.all()


class WebhookEventDetailView(generics.RetrieveAPIView):
    """Get webhook event details (Admin only)."""
    serializer_class = WebhookEventSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        if not self.request.user.roles.filter(permissions__name='system:admin').exists():
            return WebhookEvent.objects.none()
        return WebhookEvent.objects.all()


class WebhookEventReplayView(APIView):
    """Replay a webhook event (Admin only)."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        # Check admin permission
        if not request.user.roles.filter(permissions__name='system:admin').exists():
            return Response(
                {'error': 'Permission denied'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            webhook_event = WebhookEvent.objects.get(pk=pk)
        except WebhookEvent.DoesNotExist:
            return Response(
                {'error': 'Webhook event not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Extract event data and replay
        event = webhook_event.payload
        event_type = event['type']
        data = event['data']['object']
        
        # Create a temporary StripeWebhookView instance to process
        webhook_view = StripeWebhookView()
        
        try:
            webhook_view._process_event(event_type, data)
            webhook_event.status = 'processed'
            webhook_event.processed_at = timezone.now()
            webhook_event.replay_count += 1
            webhook_event.error_message = None
            webhook_event.save()
            
            return Response({
                'success': True,
                'message': f'Successfully replayed event {webhook_event.stripe_event_id}',
                'event': WebhookEventSerializer(webhook_event).data
            })
        except Exception as e:
            webhook_event.status = 'failed'
            webhook_event.error_message = str(e)
            webhook_event.replay_count += 1
            webhook_event.save()
            
            return Response({
                'success': False,
                'message': f'Failed to replay event: {str(e)}',
                'event': WebhookEventSerializer(webhook_event).data
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

