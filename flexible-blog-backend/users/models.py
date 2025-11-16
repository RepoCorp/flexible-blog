from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    handle = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=120, blank=True)
    avatar_url = models.URLField(blank=True)
    bio = models.TextField(blank=True)

    class Roles(models.TextChoices):
        READER = "reader", "Reader"
        AUTHOR = "author", "Author"
        ADMIN = "admin", "Admin"

    role = models.CharField(max_length=16, choices=Roles.choices, default=Roles.READER)

    def __str__(self) -> str:  # pragma: no cover
        return self.username or self.email or self.handle
