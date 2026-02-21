from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PoliceLocationViewSet, AccidentReportViewSet

router = DefaultRouter()
router.register(r'locations', PoliceLocationViewSet)
router.register(r'accidents', AccidentReportViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
