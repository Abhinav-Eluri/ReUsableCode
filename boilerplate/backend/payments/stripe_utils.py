"""
Stripe configuration and utility functions for payment processing.
"""
import stripe
from django.conf import settings

# Initialize Stripe with API key
stripe.api_key = settings.STRIPE_SECRET_KEY


def create_payment_intent(amount, currency='usd', customer_id=None, metadata=None):
    """
    Create a Stripe PaymentIntent.
    
    Args:
        amount: Amount in cents (e.g., 1000 = $10.00)
        currency: Currency code (default: 'usd')
        customer_id: Optional Stripe customer ID
        metadata: Optional dict of metadata
    
    Returns:
        PaymentIntent object
    """
    params = {
        'amount': amount,
        'currency': currency,
        'automatic_payment_methods': {
            'enabled': True,
        },
    }
    
    if customer_id:
        params['customer'] = customer_id
    
    if metadata:
        params['metadata'] = metadata
    
    return stripe.PaymentIntent.create(**params)


def get_or_create_customer(user):
    """
    Get existing Stripe customer or create a new one for the user.
    """
    # 1. Check if user already has a customer ID stored
    if hasattr(user, 'stripe_customer_id') and user.stripe_customer_id:
        return user.stripe_customer_id
    
    # 2. As a fallback/backup, search Stripe by email to avoid duplicates
    try:
        customers = stripe.Customer.list(email=user.email, limit=1).data
        if customers:
            customer_id = customers[0].id
            # Save to user model for future use
            user.stripe_customer_id = customer_id
            user.save(update_fields=['stripe_customer_id'])
            return customer_id
    except Exception as e:
        print(f"Error searching Stripe customer: {e}")

    # 3. Create new customer if not found
    customer = stripe.Customer.create(
        email=user.email,
        name=f"{user.first_name} {user.last_name}".strip() or user.email,
        metadata={'user_id': str(user.id)}
    )
    
    # 4. Save to user model
    user.stripe_customer_id = customer.id
    user.save(update_fields=['stripe_customer_id'])
    
    return customer.id


def create_subscription(customer_id, price_id, trial_days=None):
    """
    Create a Stripe subscription.
    
    Args:
        customer_id: Stripe customer ID
        price_id: Stripe price ID
        trial_days: Optional trial period in days
    
    Returns:
        Subscription object
    """
    params = {
        'customer': customer_id,
        'items': [{'price': price_id}],
        'payment_behavior': 'default_incomplete',
        'expand': ['latest_invoice.payment_intent', 'pending_setup_intent'],
    }
    
    if trial_days:
        params['trial_period_days'] = trial_days
        
    return stripe.Subscription.create(**params)


def cancel_subscription(subscription_id, at_period_end=True):
    """
    Cancel a Stripe subscription.
    
    Args:
        subscription_id: Stripe subscription ID
        at_period_end: If True, cancel at end of period. If False, cancel immediately.
    
    Returns:
        Subscription object
    """
    if at_period_end:
        return stripe.Subscription.modify(
            subscription_id,
            cancel_at_period_end=True
        )
    return stripe.Subscription.cancel(subscription_id)


def verify_webhook_signature(payload, sig_header, webhook_secret):
    """
    Verify Stripe webhook signature.
    
    Args:
        payload: Raw request body
        sig_header: Stripe-Signature header value
        webhook_secret: Webhook endpoint secret
    
    Returns:
        Event object if valid
    
    Raises:
        stripe.error.SignatureVerificationError: If signature is invalid
    """
    return stripe.Webhook.construct_event(
        payload, sig_header, webhook_secret
    )


def get_payment_intent(payment_intent_id):
    """
    Retrieve a PaymentIntent by ID.
    
    Args:
        payment_intent_id: Stripe PaymentIntent ID
    
    Returns:
        PaymentIntent object
    """
    return stripe.PaymentIntent.retrieve(payment_intent_id)


def list_payment_methods(customer_id, type='card'):
    """
    List payment methods for a customer.
    
    Args:
        customer_id: Stripe customer ID
        type: Payment method type (default: 'card')
    
    Returns:
        List of PaymentMethod objects
    """
    return stripe.PaymentMethod.list(
        customer=customer_id,
        type=type,
    )


def attach_payment_method(payment_method_id, customer_id):
    """
    Attach a payment method to a customer.
    
    Args:
        payment_method_id: Stripe PaymentMethod ID
        customer_id: Stripe customer ID
    
    Returns:
        PaymentMethod object
    """
    return stripe.PaymentMethod.attach(
        payment_method_id,
        customer=customer_id,
    )


def detach_payment_method(payment_method_id):
    """
    Detach a payment method from a customer.
    
    Args:
        payment_method_id: Stripe PaymentMethod ID
    
    Returns:
        PaymentMethod object
    """
    return stripe.PaymentMethod.detach(payment_method_id)


def get_subscription(subscription_id):
    """
    Retrieve a Stripe subscription by ID.
    
    Args:
        subscription_id: Stripe subscription ID
    
    Returns:
        Subscription object
    """
    return stripe.Subscription.retrieve(subscription_id)


def list_invoices(customer_id, limit=10):
    """
    List invoices for a customer.
    
    Args:
        customer_id: Stripe customer ID
        limit: Number of invoices to retrieve
    
    Returns:
        List of Invoice objects
    """
    return stripe.Invoice.list(
        customer=customer_id,
        limit=limit,
    )


def create_checkout_session(
    customer_id,
    price_id,
    success_url,
    cancel_url,
    mode='subscription',
    trial_days=None,
    metadata=None
):
    """
    Create a Stripe Checkout Session for redirecting users to Stripe-hosted checkout.
    
    Args:
        customer_id: Stripe customer ID
        price_id: Stripe price ID
        success_url: URL to redirect after successful payment
        cancel_url: URL to redirect if user cancels
        mode: 'subscription' or 'payment' (for one-time)
        trial_days: Optional trial period in days (subscription mode only)
        metadata: Optional dict of metadata
    
    Returns:
        Checkout Session object with url for redirect
    """
    params = {
        'customer': customer_id,
        'line_items': [{'price': price_id, 'quantity': 1}],
        'mode': mode,
        'success_url': success_url,
        'cancel_url': cancel_url,
    }
    
    if metadata:
        params['metadata'] = metadata
    
    # For subscriptions with trials
    if mode == 'subscription' and trial_days and trial_days > 0:
        params['subscription_data'] = {
            'trial_period_days': trial_days,
        }
        if metadata:
            params['subscription_data']['metadata'] = metadata
    
    return stripe.checkout.Session.create(**params)
