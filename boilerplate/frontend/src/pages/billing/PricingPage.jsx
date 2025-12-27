/**
 * Pricing Page - Displays available pricing plans
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import paymentService from '@/services/payment';
import { plans as localPlans, formatPrice } from '@/config/billing';

export function PricingPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSubscription, setCurrentSubscription] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Try to load plans from backend, fallback to local config
      try {
        const backendPlans = await paymentService.getPlans();
        if (backendPlans && backendPlans.length > 0) {
          setPlans(backendPlans);
        } else {
          setPlans(localPlans);
        }
      } catch {
        // Use local plans if backend not available
        setPlans(localPlans);
      }

      // Try to get current subscription
      try {
        const subscription = await paymentService.getCurrentSubscription();
        setCurrentSubscription(subscription);
      } catch {
        // User might not have a subscription
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = (plan) => {
    if (plan.id === 'enterprise' || plan.buttonText === 'Contact Sales') {
      toast.info('Please contact our sales team for Enterprise plans');
      return;
    }
    navigate(`/checkout/${plan.id}`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-6xl mx-auto py-12 px-4">
          <div className="text-center mb-12">
            <Skeleton className="h-10 w-64 mx-auto mb-4" />
            <Skeleton className="h-6 w-96 mx-auto" />
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[500px] rounded-xl" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-12 px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Select the perfect plan for your needs. All plans include a 14-day free trial.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8">
          {plans.map((plan) => {
            const isCurrentPlan = currentSubscription?.plan?.id === plan.id;
            const isHighlighted = plan.highlighted || plan.is_highlighted;
            
            return (
              <Card 
                key={plan.id} 
                className={`relative flex flex-col transition-all duration-300 hover:shadow-xl ${
                  isHighlighted 
                    ? 'border-primary shadow-lg scale-105 ring-2 ring-primary/20' 
                    : 'hover:border-primary/50'
                }`}
              >
                {isHighlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-3 py-1">
                      <Sparkles className="w-3 h-3 mr-1" />
                      Most Popular
                    </Badge>
                  </div>
                )}
                
                <CardHeader className="text-center pb-2">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <CardDescription className="text-sm">
                    {plan.description}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="flex-1">
                  <div className="text-center mb-6">
                    <span className="text-5xl font-bold">
                      {formatPrice(plan.price, plan.currency)}
                    </span>
                    <span className="text-muted-foreground">
                      /{plan.interval}
                    </span>
                    {plan.trial_days > 0 && (
                      <p className="text-sm text-primary mt-2 font-medium">
                        {plan.trial_days}-day free trial starts now
                      </p>
                    )}
                  </div>
                  
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-3">
                        <div className="rounded-full bg-primary/10 p-1">
                          <Check className="w-3 h-3 text-primary" />
                        </div>
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                
                <CardFooter>
                  <Button 
                    className="w-full" 
                    variant={isHighlighted ? 'default' : 'outline'}
                    size="lg"
                    onClick={() => handleSelectPlan(plan)}
                    disabled={isCurrentPlan}
                  >
                    {isCurrentPlan ? 'Current Plan' : (plan.button_text || plan.buttonText || 'Get Started')}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* Money-back guarantee */}
        <div className="text-center mt-12 text-muted-foreground">
          <p>✨ 14-day free trial • No credit card required • Cancel anytime</p>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default PricingPage;
