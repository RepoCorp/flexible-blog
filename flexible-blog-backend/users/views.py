from django.http import JsonResponse, Http404
from django.shortcuts import get_object_or_404

from users.models import User
from posts.models import Post


def user_detail(request, handle: str):
    user = get_object_or_404(User, handle=handle)
    data = {
        "handle": user.handle,
        "name": user.name or user.username,
        "avatar_url": user.avatar_url,
        "bio": user.bio,
        "role": user.role,
    }
    return JsonResponse(data)


def user_posts(request, handle: str):
    user = get_object_or_404(User, handle=handle)
    posts = (
        Post.objects.filter(author=user, status=Post.Status.PUBLISHED)
        .order_by("-published_at", "-created_at")
        .values("id", "title", "slug", "summary", "published_at")
    )
    return JsonResponse({"items": list(posts)})
