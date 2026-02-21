"""
Traffic signal API URLs.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'', views.TrafficSignalViewSet, basename='signal')
router.register(r'logs', views.SignalLogViewSet, basename='signal-logs')

urlpatterns = [
    path('', include(router.urls)),
]
