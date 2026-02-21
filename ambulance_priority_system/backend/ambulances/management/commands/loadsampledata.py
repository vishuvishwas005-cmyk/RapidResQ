"""
Load sample ambulances and traffic signals.
Run: python manage.py loadsampledata
"""
from django.core.management.base import BaseCommand
from ambulances.models import Ambulance
from signals.models import TrafficSignal


class Command(BaseCommand):
    help = 'Load sample ambulances and traffic signals'

    def handle(self, *args, **options):
        from django.contrib.auth import get_user_model
        User = get_user_model()

        # Create Police User
        police_user, created = User.objects.get_or_create(
            username='police01',
            defaults={
                'role': 'police',
                'email': 'police01@example.com'
            }
        )
        if created:
            police_user.set_password('admin')
            police_user.save()
            self.stdout.write(self.style.SUCCESS('Created police user: police01'))
        else:
            self.stdout.write(self.style.WARNING('Police user already exists: police01'))

        ambulances = [
            ('AMB001', 12.9716, 77.5946),
            ('AMB002', 12.9750, 77.5900),
            ('AMB003', 12.9680, 77.6000),
        ]
        for aid, lat, lng in ambulances:
            Ambulance.objects.get_or_create(
                ambulance_id=aid,
                defaults={'lat': lat, 'lng': lng}
            )
        self.stdout.write(self.style.SUCCESS(f'Created/updated {len(ambulances)} ambulances'))

        signals_data = [
            ('Signal 1', 12.9650, 77.6000),
            ('Signal 2', 12.9580, 77.6080),
            ('Signal 3', 12.9500, 77.6150),
            ('Signal 4', 12.9400, 77.6220),
        ]
        for name, lat, lng in signals_data:
            TrafficSignal.objects.get_or_create(
                name=name,
                defaults={'lat': lat, 'lng': lng}
            )
        self.stdout.write(self.style.SUCCESS(f'Created/updated {len(signals_data)} traffic signals'))
