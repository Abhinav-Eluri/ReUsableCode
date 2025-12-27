/**
 * Billing SDK configuration - Plans and pricing data
 */

export const plans = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Perfect for individuals getting started',
    price: 9,
    currency: 'USD',
    interval: 'month',
    features: [
      '5 Projects',
      'Basic Analytics',
      'Email Support',
      '1GB Storage',
    ],
    buttonText: 'Get Started',
    highlighted: false,
  },
  {
    id: 'pro',
    name: 'Professional',
    description: 'Best for growing teams and businesses',
    price: 29,
    currency: 'USD',
    interval: 'month',
    features: [
      'Unlimited Projects',
      'Advanced Analytics',
      'Priority Support',
      '10GB Storage',
      'Custom Integrations',
      'Team Collaboration',
    ],
    buttonText: 'Start Free Trial',
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'For large organizations with custom needs',
    price: 99,
    currency: 'USD',
    interval: 'month',
    features: [
      'Everything in Pro',
      'Unlimited Storage',
      'Dedicated Account Manager',
      'Custom SLA',
      'Advanced Security',
      'API Access',
      'White-label Options',
    ],
    buttonText: 'Contact Sales',
    highlighted: false,
  },
];

export const currencies = {
  USD: { symbol: '$', name: 'US Dollar' },
  EUR: { symbol: '€', name: 'Euro' },
  GBP: { symbol: '£', name: 'British Pound' },
};

export const formatPrice = (price, currency = 'USD') => {
  const curr = currencies[currency] || currencies.USD;
  return `${curr.symbol}${price}`;
};
