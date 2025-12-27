# Stripe Payment Gateway Implementation

Implement a complete Stripe payment gateway using the Billing SDK components with Payment Intents for secure payment processing.

---

## User Review Required

> [!IMPORTANT] > **Stripe API Keys Required**: You'll need to provide your Stripe test/live API keys for the `.env` files.

> [!WARNING]  
> **Database Migration**: This implementation adds new models (Subscription, Payment, Plan) which will require running migrations.

---

## Proposed Changes

### Backend - Django Models & Configuration

#### [NEW] [stripe.py](file:///Users/abhinaveluri/workflowcourse/boilerplate/backend/api/stripe.py)

Stripe configuration and utility functions:

- Initialize Stripe with API key
- Helper functions for creating PaymentIntents
- Webhook signature verification

#### [MODIFY] [models.py](file:///Users/abhinaveluri/workflowcourse/boilerplate/backend/api/models.py)

Add payment-related models:

```python
class Plan(models.Model):
    stripe_price_id = models.CharField(max_length=255, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='usd')
    interval = models.CharField(max_length=20)  # 'month', 'year', 'one_time'
    features = models.JSONField(default=list)
    is_active = models.BooleanField(default=True)

class Subscription(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    stripe_subscription_id = models.CharField(max_length=255, unique=True)
    stripe_customer_id = models.CharField(max_length=255)
    plan = models.ForeignKey(Plan, on_delete=models.SET_NULL, null=True)
    status = models.CharField(max_length=50)  # active, canceled, past_due
    current_period_start = models.DateTimeField()
    current_period_end = models.DateTimeField()

class Payment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    stripe_payment_intent_id = models.CharField(max_length=255, unique=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3)
    status = models.CharField(max_length=50)  # succeeded, pending, failed
    created_at = models.DateTimeField(auto_now_add=True)
```

#### [NEW] [payment_serializers.py](file:///Users/abhinaveluri/workflowcourse/boilerplate/backend/api/payment_serializers.py)

Serializers for Plan, Subscription, and Payment models.

#### [MODIFY] [views.py](file:///Users/abhinaveluri/workflowcourse/boilerplate/backend/api/views.py)

Add payment views:

- `CreatePaymentIntentView`: Create Stripe PaymentIntent
- `SubscriptionViewSet`: CRUD for user subscriptions
- `PlanListView`: List available plans
- `PaymentHistoryView`: Get user's payment history
- `StripeWebhookView`: Handle Stripe webhooks

#### [MODIFY] [urls.py](file:///Users/abhinaveluri/workflowcourse/boilerplate/backend/api/urls.py)

Add payment-related URL routes:

- `POST /api/payments/create-intent/`
- `GET /api/payments/history/`
- `GET /api/plans/`
- `GET/POST /api/subscriptions/`
- `POST /api/webhooks/stripe/`

#### [MODIFY] [requirements.txt](file:///Users/abhinaveluri/workflowcourse/boilerplate/backend/requirements.txt)

Add `stripe` package.

---

### Frontend - Billing SDK Components

#### [NEW] [billingsdk-config.js](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/lib/billingsdk-config.js)

Configuration file with plans array matching backend:

```javascript
export const plans = [
  {
    id: "starter",
    name: "Starter",
    price: 9,
    currency: "USD",
    interval: "month",
    features: ["5 Projects", "Basic Analytics", "Email Support"],
    buttonText: "Get Started",
    highlighted: false,
  },
  // ... Pro and Enterprise plans
];
```

#### [NEW] [components/billingsdk/](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/components/billingsdk)

Add Billing SDK components via CLI:

- `pricing-table-one` - Pricing display with plan selection
- `payment-method-manager` - Add/remove payment methods
- `subscription-management` - View/cancel subscription
- `invoice-history` - Payment history table

---

### Frontend - Pages

#### [NEW] [PricingPage.jsx](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/pages/billing/PricingPage.jsx)

Pricing page with:

- PricingTableOne component displaying plans
- Plan selection triggers checkout flow
- Responsive grid layout

#### [NEW] [CheckoutPage.jsx](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/pages/billing/CheckoutPage.jsx)

Checkout page with:

- Stripe Elements for card input
- Selected plan summary
- Payment processing with PaymentIntent
- Error handling and loading states

#### [NEW] [BillingDashboard.jsx](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/pages/billing/BillingDashboard.jsx)

Billing management dashboard:

- Current subscription status
- Payment method management
- Invoice history
- Upgrade/downgrade options

#### [NEW] [payment.js](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/services/payment.js)

Payment service layer for API calls:

- `createPaymentIntent()`
- `getPlans()`
- `getSubscription()`
- `cancelSubscription()`
- `getPaymentHistory()`

---

### Frontend - Routing & Layout Updates

#### [MODIFY] [App.jsx](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/App.jsx)

Add billing routes:

```jsx
<Route path="/pricing" element={<PricingPage />} />
<Route element={<ProtectedRoute />}>
  <Route path="/checkout/:planId" element={<CheckoutPage />} />
  <Route path="/billing" element={<BillingDashboard />} />
</Route>
```

#### [MODIFY] [app-sidebar.jsx](file:///Users/abhinaveluri/workflowcourse/boilerplate/frontend/src/components/app-sidebar.jsx)

Add Billing section to sidebar navigation:

```jsx
{
  title: "Billing",
  url: "/billing",
  icon: CreditCard,
}
```

---

## Payment Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Stripe

    User->>Frontend: Select Plan
    Frontend->>Backend: POST /api/payments/create-intent/
    Backend->>Stripe: Create PaymentIntent
    Stripe-->>Backend: PaymentIntent + client_secret
    Backend-->>Frontend: client_secret
    Frontend->>User: Show payment form
    User->>Frontend: Enter card details
    Frontend->>Stripe: Confirm payment with Elements
    Stripe-->>Frontend: Payment result
    Frontend->>Backend: POST /api/subscriptions/
    Backend->>Stripe: Create subscription
    Stripe-->>Backend: Subscription created
    Backend-->>Frontend: Success response
    Frontend->>User: Show success page
```

---

## Verification Plan

### Automated Tests

No existing payment tests to run. Manual verification preferred for payment flows due to Stripe integration complexity.

### Manual Verification

1. **Backend API Test** (using browser or curl):

   - Start backend server: `cd backend && source venv/bin/activate && python manage.py runserver`
   - Login and get token
   - Test plan listing: `GET /api/plans/`
   - Test payment intent creation: `POST /api/payments/create-intent/`

2. **Frontend Flow Test** (using browser):

   - Start frontend: `cd frontend && npm run dev`
   - Login with test credentials (test@gmail.com / TestUser@123)
   - Navigate to /pricing page
   - Verify pricing table displays correctly
   - Click on a plan to go to checkout
   - Use Stripe test card (4242 4242 4242 4242)
   - Verify payment success redirect
   - Navigate to /billing to verify subscription displays

3. **User Verification Request**:
   - Please provide Stripe test API keys to configure in `.env` files
   - After implementation, manually test the checkout flow
