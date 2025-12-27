import stripe
from django.core.management.base import BaseCommand
from django.conf import settings
from payments.models import Plan

class Command(BaseCommand):
    help = 'Sync predefined plans with Stripe and update the database'

    def handle(self, *args, **options):
        if not settings.STRIPE_SECRET_KEY or settings.STRIPE_SECRET_KEY == 'sk_test_your_test_key_here':
            self.stdout.write(self.style.ERROR('STRIPE_SECRET_KEY is not set in environment variables.'))
            return

        stripe.api_key = settings.STRIPE_SECRET_KEY

        # Predefined plans from billing.js
        plans_data = [
            {
                'id': 'starter',
                'name': 'Starter',
                'description': 'Perfect for individuals getting started',
                'price': 9.00,
                'currency': 'usd',
                'interval': 'month',
                'features': ['5 Projects', 'Basic Analytics', 'Email Support', '1GB Storage'],
                'button_text': 'Get Started',
                'trial_days': 14,
                'highlighted': False,
                'sort_order': 1
            },
            {
                'id': 'pro',
                'name': 'Professional',
                'description': 'Best for growing teams and businesses',
                'price': 29.00,
                'currency': 'usd',
                'interval': 'month',
                'features': ['Unlimited Projects', 'Advanced Analytics', 'Priority Support', '10GB Storage', 'Custom Integrations', 'Team Collaboration'],
                'button_text': 'Start Free Trial',
                'trial_days': 14,
                'highlighted': True,
                'sort_order': 2
            },
            {
                'id': 'enterprise',
                'name': 'Enterprise',
                'description': 'For large organizations with custom needs',
                'price': 99.00,
                'currency': 'usd',
                'interval': 'month',
                'features': ['Everything in Pro', 'Unlimited Storage', 'Dedicated Account Manager', 'Custom SLA', 'Advanced Security', 'API Access', 'White-label Options'],
                'button_text': 'Contact Sales',
                'trial_days': 14,
                'highlighted': False,
                'sort_order': 3
            }
        ]

        for data in plans_data:
            try:
                # 1. Search for existing product or create it
                products = stripe.Product.list(limit=100)
                product = next((p for p in products.data if p.name == data['name']), None)
                
                if not product:
                    self.stdout.write(f"Creating Stripe Product for {data['name']}...")
                    product = stripe.Product.create(
                        name=data['name'],
                        description=data['description'],
                    )
                
                # 2. Search for existing price or create it
                prices = stripe.Price.list(product=product.id, active=True)
                amount_cents = int(data['price'] * 100)
                price = next((p for p in prices.data if p.unit_amount == amount_cents and p.recurring['interval'] == data['interval']), None)
                
                if not price:
                    self.stdout.write(f"Creating Stripe Price for {data['name']}...")
                    price = stripe.Price.create(
                        unit_amount=amount_cents,
                        currency=data['currency'],
                        recurring={"interval": data['interval']},
                        product=product.id,
                    )

                # 3. Update or create the Plan in the database
                plan, created = Plan.objects.update_or_create(
                    name=data['name'],
                    interval=data['interval'],
                    defaults={
                        'stripe_price_id': price.id,
                        'stripe_product_id': product.id,
                        'description': data['description'],
                        'price': data['price'],
                        'currency': data['currency'],
                        'features': data['features'],
                        'is_active': True,
                        'is_highlighted': data['highlighted'],
                        'button_text': data.get('button_text', 'Get Started'),
                        'trial_days': data.get('trial_days', 14),
                        'sort_order': data['sort_order']
                    }
                )
                
                status = "Created" if created else "Updated"
                self.stdout.write(self.style.SUCCESS(f"{status} plan: {plan.name} ({plan.stripe_price_id})"))

            except Exception as e:
                self.stdout.write(self.style.ERROR(f"Error syncing {data['name']}: {str(e)}"))

        self.stdout.write(self.style.SUCCESS('Stripe plans sync completed!'))
