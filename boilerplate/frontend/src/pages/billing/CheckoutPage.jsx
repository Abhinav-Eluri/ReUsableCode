/**
 * Checkout Page - Redirects to Stripe Checkout
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Lock, CreditCard, CheckCircle, Sparkles, ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { plans, formatPrice } from '@/config/billing';
import paymentService from '@/services/payment';

// Main Checkout Page
export function CheckoutPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [plan, setPlan] = useState(null);

  // Check for success/cancel query params
  const isSuccess = searchParams.get('success') === 'true';
  const isCanceled = searchParams.get('canceled') === 'true';

  useEffect(() => {
    if (isCanceled) {
      toast.error('Checkout was canceled');
      navigate('/pricing');
      return;
    }
    loadPlan();
  }, [planId, navigate, isCanceled]);

  const loadPlan = async () => {
    setLoading(true);
    try {
      // 1. Fetch available plans from backend to get real IDs
      let backendPlans = [];
      try {
        backendPlans = await paymentService.getPlans();
      } catch (err) {
        console.error('Failed to fetch backend plans', err);
      }

      // 2. Try to find the plan by matching ID or Name
      let selectedPlan = backendPlans.find(p => 
        String(p.id) === String(planId) || 
        p.name.toLowerCase() === String(planId).toLowerCase()
      );
      
      // 3. Fallback to local config if still not found (mostly for UI display)
      if (!selectedPlan) {
        selectedPlan = plans.find(p => 
          String(p.id) === String(planId) || 
          p.name.toLowerCase() === String(planId).toLowerCase()
        );
      }

      if (!selectedPlan) {
        toast.error('Plan not found');
        navigate('/pricing');
        return;
      }

      setPlan(selectedPlan);
    } catch (err) {
      console.error('Error loading checkout:', err);
      toast.error('Failed to load checkout page');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!plan) return;
    
    setRedirecting(true);
    try {
      // Create checkout session and redirect to Stripe
      const result = await paymentService.createCheckoutSession(plan.id);
      
      if (result.checkout_url) {
        // Redirect to Stripe Checkout
        window.location.href = result.checkout_url;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (error) {
      console.error('Error creating checkout session:', error);
      toast.error('Failed to start checkout. Please try again.');
      setRedirecting(false);
    }
  };

  if (isSuccess) {
    return (
      <DashboardLayout>
        <div className="max-w-lg mx-auto py-20 text-center">
          <div className="mb-6">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
          </div>
          <h1 className="text-3xl font-bold mb-2">Payment Successful!</h1>
          <p className="text-muted-foreground mb-6">
            Thank you for your purchase. Your subscription is now active.
          </p>
          <Button onClick={() => navigate('/billing')}>
            Go to Billing Dashboard
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  if (loading || !plan) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto py-12 px-4">
          <Skeleton className="h-8 w-32 mb-8" />
          <div className="grid md:grid-cols-2 gap-8">
            <Skeleton className="h-[400px] rounded-xl" />
            <Skeleton className="h-[300px] rounded-xl" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-12 px-4">
        {/* Back Button */}
        <Button
          variant="ghost"
          className="mb-8"
          onClick={() => navigate('/pricing')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Pricing
        </Button>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
              <CardDescription>Review your subscription details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Billed {plan.interval}ly
                  </p>
                </div>
                <span className="text-2xl font-bold">
                  {formatPrice(plan.price, plan.currency)}
                </span>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="font-medium mb-3">Features included:</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                {plan.trial_days > 0 && (
                  <>
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Due today</span>
                      <span>$0.00</span>
                    </div>
                    <div className="text-sm text-primary font-medium italic">
                      Free trial for {plan.trial_days} days
                    </div>
                  </>
                )}
                <div className="flex justify-between items-center font-semibold text-lg pt-2 border-t">
                  <span>{plan.trial_days > 0 ? `Total after ${plan.trial_days} days` : 'Total'}</span>
                  <span>{formatPrice(plan.price, plan.currency)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Checkout Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Secure Checkout
              </CardTitle>
              <CardDescription>
                {plan.trial_days > 0 
                  ? `Start your ${plan.trial_days}-day free trial. You won't be charged until the trial ends.`
                  : 'Complete your purchase securely with Stripe'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <Lock className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-1">
                  You'll be redirected to Stripe's secure checkout page
                </p>
                <p className="text-xs text-muted-foreground">
                  PCI compliant • 256-bit encryption
                </p>
              </div>
              
              <Button 
                className="w-full" 
                size="lg"
                onClick={handleCheckout}
                disabled={redirecting}
              >
                {redirecting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Redirecting to Stripe...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {plan.trial_days > 0 ? (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        Start {plan.trial_days}-day Free Trial
                      </>
                    ) : (
                      <>
                        <ExternalLink className="w-4 h-4" />
                        Proceed to Checkout
                      </>
                    )}
                  </span>
                )}
              </Button>
              
              <p className="text-xs text-center text-muted-foreground">
                <Lock className="w-3 h-3 inline mr-1" />
                Secured by Stripe. Your payment information is encrypted.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default CheckoutPage;
