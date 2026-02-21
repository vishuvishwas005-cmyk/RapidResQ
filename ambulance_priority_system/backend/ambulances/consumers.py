"""
WebSocket consumer for real-time ambulance updates.
"""
import json
from channels.generic.websocket import AsyncWebsocketConsumer


class AmbulanceConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_group_name = 'ambulance_map'
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        data = json.loads(text_data)
        action = data.get('action')
        payload = data.get('payload', {})

        if action == 'update_position':
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'ambulance_update',
                    'payload': payload
                }
            )
        elif action == 'signal_update':
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'signal_update',
                    'payload': payload
                }
            )

    async def ambulance_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'ambulance_update',
            'payload': event['payload']
        }))

    async def signal_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'signal_update',
            'payload': event['payload']
        }))

    async def police_alert(self, event):
        await self.send(text_data=json.dumps({
            'type': 'accident_alert',
            'data': event['message']
        }))
