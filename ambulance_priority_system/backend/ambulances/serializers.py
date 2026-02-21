"""
Ambulance serializers.
"""
from rest_framework import serializers
from .models import Ambulance, TripLog


class AmbulanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ambulance
        fields = [
            'id', 'ambulance_id', 'lat', 'lng', 'heading',
            'is_emergency', 'destination_lat', 'destination_lng',
            'route_points', 'updated_at'
        ]


class TripLogSerializer(serializers.ModelSerializer):
    ambulance_id = serializers.CharField(source='ambulance.ambulance_id', read_only=True)

    class Meta:
        model = TripLog
        fields = ['id', 'ambulance', 'ambulance_id', 'start_lat', 'start_lng', 'end_lat', 'end_lng', 'distance_km', 'started_at', 'completed_at']
