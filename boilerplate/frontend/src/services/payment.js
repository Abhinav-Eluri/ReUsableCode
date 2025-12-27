/**
 * Payment service layer for API calls
 */
import api from './api';

const paymentService = {
  /**
   * Get Stripe publishable key from backend
   */
  getStripeConfig: async () => {
    const response = await api.get('/payments/config/');
    return response.data;
  },

  /**
   * Get all available plans
   */
  getPlans: async () => {
    const response = await api.get('/payments/plans/');
    return response.data;
  },

  /**
   * Create a payment intent for a plan
   * @param {number} planId - The plan ID to create payment intent for
   */
  createPaymentIntent: async (planId) => {
    const response = await api.post('/payments/create-intent/', {
      plan_id: planId,
    });
    return response.data;
  },

  /**
   * Create a checkout session and return the URL for redirect
   * @param {number} planId - The plan ID to create checkout session for
   */
  createCheckoutSession: async (planId) => {
    const response = await api.post('/payments/create-checkout-session/', {
      plan_id: planId,
    });
    return response.data;
  },

  /**
   * Get current active subscription
   */
  getCurrentSubscription: async () => {
    const response = await api.get('/payments/subscriptions/current/');
    return response.data;
  },

  /**
   * Get all user subscriptions
   */
  getSubscriptions: async () => {
    const response = await api.get('/payments/subscriptions/');
    return response.data;
  },

  /**
   * Create a new subscription
   * @param {number} planId - The plan ID
   * @param {string} paymentMethodId - Stripe payment method ID
   */
  createSubscription: async (planId, paymentMethodId) => {
    const response = await api.post('/payments/subscriptions/create/', {
      plan_id: planId,
      payment_method_id: paymentMethodId,
    });
    return response.data;
  },

  /**
   * Cancel current subscription
   */
  cancelSubscription: async () => {
    const response = await api.post('/payments/subscriptions/cancel/');
    return response.data;
  },

  /**
   * Get payment history
   */
  getPaymentHistory: async () => {
    const response = await api.get('/payments/history/');
    return response.data;
  },
};

export default paymentService;
