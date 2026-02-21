"""
Ambulance API URLs.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'', views.AmbulanceViewSet, basename='ambulance')
router.register(r'trips', views.TripLogViewSet, basename='trips')

urlpatterns = [
    path('', include(router.urls)),
    path('public-map/', views.PublicMapDataView.as_view()),
]
