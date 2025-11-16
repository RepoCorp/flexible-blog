from django.contrib import admin

from .models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("id", "username", "email", "handle", "role")
    search_fields = ("username", "email", "handle")
    list_filter = ("role",)
