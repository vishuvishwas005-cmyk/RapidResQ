from django.urls import re_path
from police import consumers

websocket_urlpatterns = [
    re_path(r'ws/police/alerts/$', consumers.AccidentConsumer.as_asgi()),
]
