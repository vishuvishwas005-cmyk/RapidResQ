"""
Route API views.
"""
from rest_framework import viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Route
from .serializers import RouteSerializer


class RouteViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Route.objects.all()
    serializer_class = RouteSerializer


class SampleRouteView(APIView):
    """Return sample route coordinates for demo."""

    def get(self, request):
        sample = {
            'start': {'lat': 12.9716, 'lng': 77.5946},
            'end': {'lat': 12.9352, 'lng': 77.6245},
            'waypoints': [
                [12.9650, 77.6000],
                [12.9550, 77.6100],
                [12.9450, 77.6180],
            ],
            'distance_km': 5.2,
        }
        return Response(sample)
