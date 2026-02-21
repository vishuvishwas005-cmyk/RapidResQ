from django.contrib import admin
from .models import Ambulance, TripLog

@admin.register(Ambulance)
class AmbulanceAdmin(admin.ModelAdmin):
    list_display = ['ambulance_id', 'lat', 'lng', 'is_emergency']

@admin.register(TripLog)
class TripLogAdmin(admin.ModelAdmin):
    list_display = ['ambulance', 'start_lat', 'start_lng', 'end_lat', 'end_lng', 'started_at']
