"""
ASGI config for Ambulance Priority System.
Supports both HTTP and WebSocket.
"""
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from channels.security.websocket import AllowedHostsOriginValidator
from ambulances import routing as ambulance_routing
from police import routing as police_routing

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

django_asgi_app = get_asgi_application()

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': AllowedHostsOriginValidator(
        AuthMiddlewareStack(
            URLRouter(
                ambulance_routing.websocket_urlpatterns + police_routing.websocket_urlpatterns
            )
        )
    ),
})
