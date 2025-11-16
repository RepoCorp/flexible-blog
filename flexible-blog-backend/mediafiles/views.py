import os
import re
import uuid
from datetime import datetime, timedelta

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from django.http import JsonResponse
from django.views.decorators.http import require_POST


def _sanitize_filename(name: str) -> str:
    # Keep it simple: remove path parts, allow alnum, dot, dash, underscore
    base = os.path.basename(name)
    base = re.sub(r"[^A-Za-z0-9._-]", "_", base)[:200]
    return base or f"upload-{uuid.uuid4().hex}"


@require_POST
def sign_upload(request):
    # Expect JSON: { filename, contentType }
    import json

    payload = json.loads(request.body or b"{}")
    filename = _sanitize_filename(payload.get("filename") or f"upload-{uuid.uuid4().hex}.bin")
    content_type = payload.get("contentType", "application/octet-stream")
    bucket = os.getenv("AWS_S3_BUCKET", "")
    region = os.getenv("AWS_REGION", "us-east-1")
    if not bucket:
        return JsonResponse({"error": "S3 bucket not configured"}, status=500)

    # Key prefix to avoid collisions, could be per-user in the future
    key = f"uploads/{datetime.utcnow().strftime('%Y/%m/%d')}/{uuid.uuid4().hex}-{filename}"

    try:
        s3 = boto3.client("s3", region_name=region)
        url = s3.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": bucket,
                "Key": key,
                "ContentType": content_type,
            },
            ExpiresIn=600,
        )
    except (BotoCoreError, ClientError) as e:
        return JsonResponse({"error": "failed to sign upload", "details": str(e)}, status=500)

    object_url = f"https://{bucket}.s3.{region}.amazonaws.com/{key}"
    return JsonResponse(
        {
            "method": "PUT",
            "url": url,
            "headers": {"Content-Type": content_type},
            "expiresIn": 600,
            "objectUrl": object_url,
            "key": key,
        }
    )
