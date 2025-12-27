/**
 * Billing Dashboard - Manage subscription and view payment history
 */
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  CreditCard, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  ArrowUpRight,
  Download,
  Sparkles,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import paymentService from '@/services/payment';
import { formatPrice } from '@/config/billing';

// Status badge component
function StatusBadge({ status }) {
  const statusConfig = {
    active: { variant: 'default', icon: CheckCircle, label: 'Active', className: 'bg-green-500' },
    trialing: { variant: 'default', icon: Sparkles, label: 'Trialing', className: 'bg-amber-500' },
    canceled: { variant: 'secondary', icon: XCircle, label: 'Canceled', className: '' },
    past_due: { variant: 'destructive', icon: AlertCircle, label: 'Past Due', className: '' },
    succeeded: { variant: 'default', icon: CheckCircle, label: 'Succeeded', className: 'bg-green-500' },
    pending: { variant: 'secondary', icon: AlertCircle, label: 'Pending', className: '' },
    failed: { variant: 'destructive', icon: XCircle, label: 'Failed', className: '' },
  };

  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={config.className}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </Badge>
  );
}

export function BillingDashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    // Show success message if redirected from checkout
    if (searchParams.get('success') === 'true') {
      toast.success('Welcome! Your subscription is now active.');
    }
    loadData();
  }, [searchParams]);

  const loadData = async () => {
    try {
      // Load current subscription
      try {
        const sub = await paymentService.getCurrentSubscription();
        setSubscription(sub);
      } catch (error) {
        // No active subscription
        console.log('No active subscription');
      }

      // Load payment history
      try {
        const history = await paymentService.getPaymentHistory();
        setPayments(history);
      } catch (error) {
        console.log('No payment history');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    setCanceling(true);
    try {
      await paymentService.cancelSubscription();
      toast.success('Subscription canceled successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to cancel subscription');
    } finally {
      setCanceling(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto py-8 px-4 space-y-8">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[200px] rounded-xl" />
          <Skeleton className="h-[300px] rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-8 px-4 space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Billing</h1>
            <p className="text-muted-foreground">
              Manage your subscription and billing information
            </p>
          </div>
          {!subscription && (
            <Button onClick={() => navigate('/pricing')}>
              <Sparkles className="w-4 h-4 mr-2" />
              Upgrade Plan
            </Button>
          )}
        </div>

        {/* Current Subscription */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Current Plan
            </CardTitle>
            <CardDescription>
              Your current subscription details
            </CardDescription>
          </CardHeader>
          <CardContent>
            {subscription ? (
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-bold">
                      {subscription.plan?.name || 'Pro Plan'}
                    </h3>
                    <p className="text-muted-foreground">
                      {formatPrice(subscription.plan?.price || 29, subscription.plan?.currency || 'USD')}/
                      {subscription.plan?.interval || 'month'}
                    </p>
                  </div>
                  <StatusBadge status={subscription.status} />
                </div>

                <Separator />

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Current period</p>
                      <p className="font-medium">
                        {formatDate(subscription.current_period_start)} - {formatDate(subscription.current_period_end)}
                      </p>
                    </div>
                  </div>

                  {subscription.cancel_at_period_end && (
                    <div className="flex items-center gap-3 text-amber-600">
                      <AlertCircle className="w-5 h-5" />
                      <div>
                        <p className="text-sm">Cancels on</p>
                        <p className="font-medium">
                          {formatDate(subscription.current_period_end)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => navigate('/pricing')}>
                    Change Plan
                  </Button>
                  
                  {['active', 'trialing'].includes(subscription.status) && !subscription.cancel_at_period_end && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" className="text-destructive hover:text-destructive">
                          Cancel Subscription
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancel Subscription?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Your subscription will remain active until the end of the current billing period.
                            You can resubscribe at any time.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleCancelSubscription}
                            disabled={canceling}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {canceling ? 'Canceling...' : 'Cancel Subscription'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            ) : searchParams.get('success') === 'true' ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
                <h3 className="font-semibold mb-2">Confirming your subscription...</h3>
                <p className="text-muted-foreground mb-4 max-w-xs mx-auto">
                  We're finalizing your plan details with Stripe. This usually takes just a few seconds.
                </p>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">No Active Subscription</h3>
                <p className="text-muted-foreground mb-4">
                  You're currently on the free plan. Upgrade to unlock premium features.
                </p>
                <Button onClick={() => navigate('/pricing')}>
                  View Plans
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
            <CardDescription>
              View your past invoices and payment receipts
            </CardDescription>
          </CardHeader>
          <CardContent>
            {payments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>{formatDate(payment.created_at)}</TableCell>
                      <TableCell>{payment.description || 'Subscription payment'}</TableCell>
                      <TableCell className="font-medium">
                        {formatPrice(payment.amount, payment.currency)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={payment.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {payment.receipt_url ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(payment.receipt_url, '_blank')}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            Receipt
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No payment history yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stripe Customer Portal Link */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Need to update payment method or download invoices?
          </p>
          <Button variant="link" className="text-primary">
            Open Customer Portal
            <ArrowUpRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default BillingDashboard;
