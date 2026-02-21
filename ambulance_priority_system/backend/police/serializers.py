from rest_framework import serializers
from police.models import PoliceLocation, AccidentReport
from django.contrib.auth import get_user_model

User = get_user_model()

class PoliceLocationSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = PoliceLocation
        fields = ['id', 'user', 'username', 'lat', 'lng', 'updated_at']
        read_only_fields = ['user']

class AccidentReportSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = AccidentReport
        fields = ['id', 'user', 'username', 'lat', 'lng', 'description', 'status', 'created_at', 'updated_at']
        read_only_fields = ['user']
