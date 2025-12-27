import stripe
from django.core.management.base import BaseCommand
from django.conf import settings
from django.contrib.auth import get_user_model
from payments.models import Plan, Subscription, Payment

User = get_user_model()

class Command(BaseCommand):
    help = 'Clears all Stripe test data (customers, subscriptions, products) and local payment records'

    def handle(self, *args, **options):
        stripe.api_key = settings.STRIPE_SECRET_KEY
        
        self.stdout.write(self.style.WARNING('Starting fresh: Clearing Stripe and local data...'))

        # 1. Delete Stripe Customers (this cancels their subscriptions too)
        self.stdout.write('Deleting Stripe customers...')
        customers = stripe.Customer.list(limit=100)
        count = 0
        for customer in customers.auto_paging_iter():
            try:
                stripe.Customer.delete(customer.id)
                count += 1
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'Could not delete customer {customer.id}: {e}'))
        self.stdout.write(self.style.SUCCESS(f'Deleted {count} Stripe customers.'))

        # 2. Delete Stripe Products & Prices
        self.stdout.write('Archiving Stripe products and prices...')
        products = stripe.Product.list(limit=100)
        p_count = 0
        for product in products.auto_paging_iter():
            try:
                # Deleting products in Stripe is only possible if they have no prices or are unused
                # Archiving is safer and effectively hides them
                stripe.Product.modify(product.id, active=False)
                p_count += 1
            except Exception as e:
                self.stdout.write(self.style.ERROR(f'Could not archive product {product.id}: {e}'))
        self.stdout.write(self.style.SUCCESS(f'Archived {p_count} Stripe products.'))

        # 3. Clear Local Database
        self.stdout.write('Clearing local database tables...')
        
        sub_count = Subscription.objects.all().count()
        Subscription.objects.all().delete()
        self.stdout.write(f'Deleted {sub_count} local subscriptions.')

        pay_count = Payment.objects.all().count()
        Payment.objects.all().delete()
        self.stdout.write(f'Deleted {pay_count} local payments.')

        plan_count = Plan.objects.all().count()
        Plan.objects.all().delete()
        self.stdout.write(f'Deleted {plan_count} local plans.')

        # 4. Reset User Stripe IDs
        user_count = User.objects.filter(stripe_customer_id__isnull=False).update(stripe_customer_id=None)
        self.stdout.write(f'Reset stripe_customer_id for {user_count} users.')

        self.stdout.write(self.style.SUCCESS('--- ALL DATA CLEARED ---'))
        self.stdout.write(self.style.WARNING('Next Step: Run "python manage.py sync_stripe_plans" to recreate your plans in Stripe.'))
