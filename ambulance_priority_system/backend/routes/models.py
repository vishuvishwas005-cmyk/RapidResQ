"""
Route models for ambulance paths.
"""
from django.db import models


class Route(models.Model):
    name = models.CharField(max_length=100)
    start_lat = models.FloatField()
    start_lng = models.FloatField()
    end_lat = models.FloatField()
    end_lng = models.FloatField()
    waypoints = models.JSONField(default=list)
    distance_km = models.FloatField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
