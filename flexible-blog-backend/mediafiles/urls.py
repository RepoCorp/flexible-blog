from django.urls import path

from . import views

urlpatterns = [
    path("uploads/sign/", views.sign_upload, name="sign-upload"),
]
