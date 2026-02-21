"""
Ambulance models.
"""
from django.db import models


class Ambulance(models.Model):
    ambulance_id = models.CharField(max_length=20, unique=True)
    lat = models.FloatField(default=0.0)
    lng = models.FloatField(default=0.0)
    heading = models.FloatField(default=0.0)
    is_emergency = models.BooleanField(default=False)
    destination_lat = models.FloatField(null=True, blank=True)
    destination_lng = models.FloatField(null=True, blank=True)
    route_points = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.ambulance_id


class TripLog(models.Model):
    ambulance = models.ForeignKey(Ambulance, on_delete=models.CASCADE)
    start_lat = models.FloatField()
    start_lng = models.FloatField()
    end_lat = models.FloatField()
    end_lng = models.FloatField()
    distance_km = models.FloatField(default=0)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
