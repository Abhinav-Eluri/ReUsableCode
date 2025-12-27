/**
 * Stripe configuration and provider setup
 */
import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe with publishable key from environment
const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_your_test_key_here';

// Lazy load Stripe to improve initial page load
let stripePromise = null;

export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(stripePublishableKey);
  }
  return stripePromise;
};

// Stripe Elements appearance options
export const stripeAppearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#6366f1', // Indigo color
    colorBackground: '#ffffff',
    colorText: '#1f2937',
    colorDanger: '#ef4444',
    fontFamily: 'Inter, system-ui, sans-serif',
    spacingUnit: '4px',
    borderRadius: '8px',
  },
  rules: {
    '.Input': {
      border: '1px solid #e5e7eb',
      boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    },
    '.Input:focus': {
      border: '2px solid #6366f1',
      boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.1)',
    },
    '.Label': {
      fontWeight: '500',
    },
  },
};

// Dark mode appearance
export const stripeAppearanceDark = {
  theme: 'night',
  variables: {
    colorPrimary: '#818cf8',
    colorBackground: '#1f2937',
    colorText: '#f9fafb',
    colorDanger: '#f87171',
    fontFamily: 'Inter, system-ui, sans-serif',
    spacingUnit: '4px',
    borderRadius: '8px',
  },
};
