from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from police.models import PoliceLocation, AccidentReport
from police.serializers import PoliceLocationSerializer, AccidentReportSerializer
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

class PoliceLocationViewSet(viewsets.ModelViewSet):
    queryset = PoliceLocation.objects.all()
    serializer_class = PoliceLocationSerializer
    
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['post'])
    def update_location(self, request):
        lat = request.data.get('lat')
        lng = request.data.get('lng')
        if lat is None or lng is None:
            return Response({'error': 'Lat and Lng are required'}, status=status.HTTP_400_BAD_REQUEST)
        
        location, created = PoliceLocation.objects.update_or_create(
            user=request.user,
            defaults={'lat': lat, 'lng': lng}
        )
        return Response(PoliceLocationSerializer(location).data)

class AccidentReportViewSet(viewsets.ModelViewSet):
    queryset = AccidentReport.objects.all().order_by('-created_at')
    serializer_class = AccidentReportSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        accident = serializer.save(user=user)
        
        # Trigger WebSocket notification for Police
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            "police_alerts",
            {
                "type": "police_alert",
                "message": {
                    "id": accident.id,
                    "lat": accident.lat,
                    "lng": accident.lng,
                    "description": accident.description,
                    "username": accident.user.username if accident.user else "Anonymous",
                    "created_at": str(accident.created_at)
                }
            }
        )
        # Also notify ambulances
        async_to_sync(channel_layer.group_send)(
            "ambulance_map",
            {
                "type": "police_alert", # Re-using type for simplicity or use 'accident_alert'
                "message": {
                    "id": accident.id,
                    "lat": accident.lat,
                    "lng": accident.lng,
                    "description": accident.description,
                    "created_at": str(accident.created_at)
                }
            }
        )
