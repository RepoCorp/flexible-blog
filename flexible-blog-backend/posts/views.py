from django.http import JsonResponse
from django.shortcuts import get_object_or_404

from .models import Post


def post_list(request):
    qs = Post.objects.filter(status=Post.Status.PUBLISHED).values(
        "id", "title", "slug", "summary", "published_at"
    )
    return JsonResponse({"items": list(qs)})


def post_detail(request, slug: str):
    post = get_object_or_404(Post, slug=slug, status=Post.Status.PUBLISHED)
    data = {
        "id": post.id,
        "title": post.title,
        "slug": post.slug,
        "summary": post.summary,
        "markdown_content": post.markdown_content,
        "cover_image_url": post.cover_image_url,
        "published_at": post.published_at,
        "author": {
            "handle": post.author.handle,
            "name": post.author.name or post.author.username,
        },
    }
    return JsonResponse(data)
