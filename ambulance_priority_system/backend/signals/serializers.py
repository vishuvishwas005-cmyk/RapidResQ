"""
Traffic signal serializers.
"""
from rest_framework import serializers
from .models import TrafficSignal, SignalLog


class TrafficSignalSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrafficSignal
        fields = ['id', 'name', 'lat', 'lng', 'status', 'ambulance_priority', 'updated_at']


class SignalLogSerializer(serializers.ModelSerializer):
    signal_name = serializers.CharField(source='signal.name', read_only=True)

    class Meta:
        model = SignalLog
        fields = ['id', 'signal', 'signal_name', 'old_status', 'new_status', 'changed_at', 'ambulance_id']
