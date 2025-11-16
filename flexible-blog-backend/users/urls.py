from django.urls import path

from . import views

urlpatterns = [
    path("<slug:handle>/", views.user_detail, name="user-detail"),
    path("<slug:handle>/posts/", views.user_posts, name="user-posts"),
]
