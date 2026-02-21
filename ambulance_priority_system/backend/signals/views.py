"""
Traffic signal API views.
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import TrafficSignal, SignalLog
from .serializers import TrafficSignalSerializer, SignalLogSerializer
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync


class TrafficSignalViewSet(viewsets.ModelViewSet):
    queryset = TrafficSignal.objects.all()
    serializer_class = TrafficSignalSerializer

    @action(detail=True, methods=['post'], url_path='set-green')
    def set_green_ambulance(self, request, pk=None):
        sig = self.get_object()
        old = sig.status
        sig.status = 'green_ambulance'
        sig.ambulance_priority = True
        sig.save()
        SignalLog.objects.create(signal=sig, old_status=old, new_status='green_ambulance',
                                 ambulance_id=request.data.get('ambulance_id', ''))
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'ambulance_map',
            {'type': 'signal_update', 'payload': TrafficSignalSerializer(sig).data}
        )
        return Response(TrafficSignalSerializer(sig).data)

    @action(detail=True, methods=['post'], url_path='reset')
    def reset_signal(self, request, pk=None):
        sig = self.get_object()
        old = sig.status
        sig.status = 'red'
        sig.ambulance_priority = False
        sig.save()
        SignalLog.objects.create(signal=sig, old_status=old, new_status='red',
                                 ambulance_id=request.data.get('ambulance_id', ''))
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'ambulance_map',
            {'type': 'signal_update', 'payload': TrafficSignalSerializer(sig).data}
        )
        return Response(TrafficSignalSerializer(sig).data)


class SignalLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SignalLog.objects.all().order_by('-changed_at')
    serializer_class = SignalLogSerializer
