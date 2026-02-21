"""
User API URLs.
"""
from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.HealthCheckView.as_view()),
    path('login/', views.AmbulanceLoginView.as_view()),
    path('ambulance-login/', views.AmbulanceRegisterView.as_view()),
    path('analyze-accident/', views.AIAnalysisView.as_view()),
]
