import hashlib
import os
from datetime import datetime, timedelta, timezone

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_POST
from rest_framework_simplejwt.tokens import RefreshToken

from users.models import User
from .models import OTPCode


def _hash_code(code: str) -> str:
    return hashlib.sha256(code.encode()).hexdigest()


@require_POST
def otp_request(request):
    # Minimal placeholder implementation (no rate limiting yet)
    import json

    payload = json.loads(request.body or b"{}")
    email = (payload.get("email") or "").strip().lower()
    if not email:
        return JsonResponse({"error": "email required"}, status=400)

    user, _ = User.objects.get_or_create(username=email, defaults={"email": email, "handle": email.split("@")[0]})

    code = f"{os.urandom(3).hex()}"[:6].upper()
    OTPCode.objects.create(
        user=user,
        code_hash=_hash_code(code),
        purpose=OTPCode.Purpose.LOGIN,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
    )

    # Send via Amazon SES (using AWS credentials configured in the environment/role)
    ses = boto3.client("ses", region_name=os.getenv("AWS_REGION", "us-east-1"))
    try:
        ses.send_email(
            Source=os.getenv("EMAIL_FROM", "no-reply@example.com"),
            Destination={"ToAddresses": [email]},
            Message={
                "Subject": {"Data": "Your login code"},
                "Body": {
                    "Text": {"Data": f"Your code is: {code}"},
                    "Html": {"Data": f"<p>Your code is: <strong>{code}</strong></p>"},
                },
            },
        )
    except (BotoCoreError, ClientError):
        # Fall back silently; in production you may want to log this
        pass
    return JsonResponse({"ok": True})


@require_POST
def otp_verify(request):
    import json

    payload = json.loads(request.body or b"{}")
    email = (payload.get("email") or "").strip().lower()
    code = (payload.get("code") or "").strip()
    if not email or not code:
        return JsonResponse({"error": "email and code required"}, status=400)

    user = get_object_or_404(User, email=email)
    code_hash = _hash_code(code)
    otp = (
        OTPCode.objects.filter(user=user, purpose=OTPCode.Purpose.LOGIN, consumed_at__isnull=True)
        .order_by("-created_at")
        .first()
    )
    if not otp or otp.code_hash != code_hash or otp.expires_at < datetime.now(timezone.utc):
        return JsonResponse({"error": "invalid code"}, status=400)

    otp.consumed_at = datetime.now(timezone.utc)
    otp.save(update_fields=["consumed_at"])

    refresh = RefreshToken.for_user(user)
    return JsonResponse({"access": str(refresh.access_token), "refresh": str(refresh)})
