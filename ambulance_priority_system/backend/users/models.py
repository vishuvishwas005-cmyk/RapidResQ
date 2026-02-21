"""
User models for Ambulance Priority System.
Role: ambulance, public, admin
"""
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [
        ('ambulance', 'Ambulance'),
        ('public', 'Public'),
        ('police', 'Police'),
        ('admin', 'Admin'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='public')
    ambulance_id = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.role})"
