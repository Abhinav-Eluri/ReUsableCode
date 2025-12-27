# Comprehensive Technical Documentation: Stripe Subscription & Free Trial System

This document provides a deep-dive into the technical implementation of the Stripe integration, covering models, backend logic, frontend flows, and asynchronous event handling.

---

## 1. Core Data Structures

### A. Backend Models (`payments/models.py`)

- **Plan**: Represents a subscription tier in our system.
- **Subscription**: Tracks the user's relationship with a plan.
  - Statuses: `active`, `trialing`, `incomplete`, `past_due`, `unpaid`, `canceled`.
- **User (`api/models.py`)**:
  - `stripe_customer_id`: Cached ID to avoid redundant customer creation.

---

## 2. Plan Synchronization (`sync_stripe_plans.py`)

Every time the product team updates plans in the code, `python manage.py sync_stripe_plans` ensures Stripe is in sync.

1. **Product Check**: It checks if a Stripe Product exists; if not, it creates it.
2. **Price Logic**: It ensures a Price with the matching amount and interval exists.
3. **Local Sync**: Saves the `stripe_price_id` to the local `Plan` database.

---

## 3. The Checkout Flow & Idempotency

### A. Subscripiton Deduplication (`CreatePaymentIntentView`)

To prevent "Multiple Subscription" objects on a single customer, the backend logic is strictly idempotent:

1. **Active Check**: It searches the local DB for ANY subscription for the user that isn't `canceled`.
2. **Re-use**: If an existing subscription is found (even if `past_due` or `unpaid`), the system **retrieves and reuses** that Stripe Subscription object instead of creating a new one. This ensures one single source of truth for the user's billing.

---

## 4. Webhook Reliability & SCA Compliance

The **StripeWebhookView** acts as the final source of truth and is hardened against production risks:

### A. Sequence Safety (Out-of-Order Events)

Stripe webhooks can arrive out of order. Our handler checks the current local status before updating:

- **Guard**: If the local DB is already `active` or `trialing`, a late `incomplete` event from Stripe will be **logically rejected** to prevent overwriting fresher data.

### B. SCA & PSD2 Compliance

To comply with European regulations (SCA/PSD2):

- **`customer.subscription.trial_will_end`**: Our system handles this event (usually sent 3 days before trial expiry). It triggers a notification log (and should trigger a user email) to warn the user that a payment is forthcoming.

### C. Graceful Expiry

- **`incomplete_expired`**: If a user abandons a checkout, Stripe eventually marks the intent as `incomplete_expired`. Our webhook listener catches this and marks the local subscription as `canceled`, allowing the user to start a fresh checkout later.

---

## 5. Free Trial Special Logic

### A. The "Success" Race Condition

When a user returns from Stripe, the Webhook might not have reached our server yet.

- **Solution**: Inside `BillingDashboard.jsx`, if `success=true` is in the URL and the backend returns `null`, the UI shows a **Confirming...** state with a loader and retries until the webhook finishes.

---

## 6. The Cancellation Flow (`SubscriptionCancelView`)

We use a "Soft Cancellation" strategy:

1. **Backend Call**: Calls `stripe.Subscription.modify(sub_id, cancel_at_period_end=True)`.
2. **Local Update**: We set `cancel_at_period_end = True` in our DB.
3. **Behavior**: The user maintains access until the end of the 14-day trial or paid month.
4. **Revocation**: Access is only revoked when Stripe sends the `customer.subscription.deleted` event at the very end of the period.

---

## 7. Troubleshooting & Fresh Starts

### Clearing Data (`clear_stripe_data.py`)

1. Deletes all Stripe Customers.
2. Archives Products/Prices.
3. Wipes local `Subscription`, `Payment`, and `Plan` tables.
4. Resets all User `stripe_customer_id` fields.

**Restart fresh:**

```bash
python manage.py clear_stripe_data
python manage.py sync_stripe_plans
```
