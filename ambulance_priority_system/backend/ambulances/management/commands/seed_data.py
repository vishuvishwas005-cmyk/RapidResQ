"""
Seed sample ambulances and traffic signals.
"""
from django.core.management.base import BaseCommand
from ambulances.models import Ambulance
from signals.models import TrafficSignal


class Command(BaseCommand):
    help = 'Seed sample ambulances and traffic signals'

    def handle(self, *args, **options):
        for aid in ['AMB001', 'AMB002', 'AMB003']:
            Ambulance.objects.get_or_create(
                ambulance_id=aid,
                defaults={'lat': 12.9716, 'lng': 77.5946}
            )
        self.stdout.write('Ambulances: AMB001, AMB002, AMB003')

        signals_data = [
            ('Signal 1', 12.9650, 77.6000),
            ('Signal 2', 12.9550, 77.6100),
            ('Signal 3', 12.9450, 77.6180),
            ('Signal 4', 12.9352, 77.6245),
        ]
        for name, lat, lng in signals_data:
            TrafficSignal.objects.get_or_create(
                name=name,
                defaults={'lat': lat, 'lng': lng, 'status': 'red'}
            )
        self.stdout.write('Traffic signals: 4 created')
        self.stdout.write(self.style.SUCCESS('Seed complete'))
