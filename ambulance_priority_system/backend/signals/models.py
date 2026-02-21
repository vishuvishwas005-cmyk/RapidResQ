"""
Traffic signal models.
"""
from django.db import models


class TrafficSignal(models.Model):
    STATUS_CHOICES = [
        ('red', 'Red'),
        ('yellow', 'Yellow'),
        ('green', 'Green'),
        ('green_ambulance', 'Green (Ambulance Lane)'),
    ]
    name = models.CharField(max_length=50)
    lat = models.FloatField()
    lng = models.FloatField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='red')
    ambulance_priority = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class SignalLog(models.Model):
    signal = models.ForeignKey(TrafficSignal, on_delete=models.CASCADE)
    old_status = models.CharField(max_length=20)
    new_status = models.CharField(max_length=20)
    changed_at = models.DateTimeField(auto_now_add=True)
    ambulance_id = models.CharField(max_length=20, blank=True)
