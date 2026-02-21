"""
URL configuration for Ambulance Priority System.
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/users/', include('users.urls')),
    path('api/ambulances/', include('ambulances.urls')),
    path('api/signals/', include('signals.urls')),
    path('api/routes/', include('routes.urls')),
    path('api/police/', include('police.urls')),
]
