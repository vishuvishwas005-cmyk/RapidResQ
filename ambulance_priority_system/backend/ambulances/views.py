"""
Ambulance API views.
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Ambulance, TripLog
from .serializers import AmbulanceSerializer, TripLogSerializer
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync


class AmbulanceViewSet(viewsets.ModelViewSet):
    queryset = Ambulance.objects.all()
    serializer_class = AmbulanceSerializer

    @action(detail=False, methods=['get'])
    def list_all(self, request):
        ambulances = Ambulance.objects.all()
        return Response(AmbulanceSerializer(ambulances, many=True).data)

    @action(detail=False, methods=['post'], url_path='select')
    def select_ambulance(self, request):
        ambulance_id = request.data.get('ambulance_id')
        if not ambulance_id:
            return Response({'error': 'ambulance_id required'}, status=400)
        amb, _ = Ambulance.objects.get_or_create(
            ambulance_id=ambulance_id,
            defaults={'lat': 12.9716, 'lng': 77.5946}
        )
        return Response(AmbulanceSerializer(amb).data)

    @action(detail=True, methods=['post'], url_path='emergency')
    def emergency_mode(self, request, pk=None):
        amb = self.get_object()
        dest_lat = request.data.get('destination_lat')
        dest_lng = request.data.get('destination_lng')
        route_points = request.data.get('route_points', [])
        amb.is_emergency = True
        amb.destination_lat = dest_lat
        amb.destination_lng = dest_lng
        amb.route_points = route_points
        amb.save()

        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'ambulance_map',
            {
                'type': 'ambulance_update',
                'payload': AmbulanceSerializer(amb).data
            }
        )
        return Response(AmbulanceSerializer(amb).data)

    @action(detail=True, methods=['post'], url_path='update-position')
    def update_position(self, request, pk=None):
        amb = self.get_object()
        amb.lat = request.data.get('lat', amb.lat)
        amb.lng = request.data.get('lng', amb.lng)
        amb.heading = request.data.get('heading', amb.heading)
        amb.save()

        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'ambulance_map',
            {
                'type': 'ambulance_update',
                'payload': AmbulanceSerializer(amb).data
            }
        )
        return Response(AmbulanceSerializer(amb).data)

    @action(detail=True, methods=['post'], url_path='reset-emergency')
    def reset_emergency(self, request, pk=None):
        amb = self.get_object()
        amb.is_emergency = False
        amb.destination_lat = None
        amb.destination_lng = None
        amb.route_points = []
        amb.save()

        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'ambulance_map',
            {'type': 'ambulance_update', 'payload': AmbulanceSerializer(amb).data}
        )
        return Response(AmbulanceSerializer(amb).data)


class PublicMapDataView(APIView):
    """Public view-only: ambulances and signals."""

    def get(self, request):
        from signals.models import TrafficSignal
        ambulances = AmbulanceSerializer(Ambulance.objects.all(), many=True).data
        signals = [
            {
                'id': s.id,
                'name': s.name,
                'lat': s.lat,
                'lng': s.lng,
                'status': s.status,
            }
            for s in TrafficSignal.objects.all()
        ]
        return Response({'ambulances': ambulances, 'signals': signals})


class TripLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TripLog.objects.all().order_by('-started_at')
    serializer_class = TripLogSerializer
