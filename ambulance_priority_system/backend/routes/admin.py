from django.contrib import admin
from .models import Route

@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ['name', 'start_lat', 'start_lng', 'end_lat', 'end_lng', 'distance_km']
