"""
Route API URLs.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'', views.RouteViewSet, basename='route')

urlpatterns = [
    path('', include(router.urls)),
    path('sample/', views.SampleRouteView.as_view()),
]
