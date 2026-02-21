from django.contrib import admin
from .models import TrafficSignal, SignalLog

@admin.register(TrafficSignal)
class TrafficSignalAdmin(admin.ModelAdmin):
    list_display = ['name', 'lat', 'lng', 'status', 'ambulance_priority']

@admin.register(SignalLog)
class SignalLogAdmin(admin.ModelAdmin):
    list_display = ['signal', 'old_status', 'new_status', 'changed_at', 'ambulance_id']
