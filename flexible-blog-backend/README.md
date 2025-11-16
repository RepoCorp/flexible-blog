Flexible Blog — Backend (Django + DRF)

This repo contains the Django REST API with passwordless email OTP and OAuth (Google), JWT (SimpleJWT), S3 media storage, and SES email. PostgreSQL via RDS.

Quick start (local)
- Create virtualenv and install: python -m venv .venv && source .venv/bin/activate && pip install -U pip && pip install -e .
- Copy env: cp .env.example .env
- Migrate and run: python manage.py migrate && python manage.py runserver 0.0.0.0:8000

Run with Docker (recommended for local dev)
- Prereq: Docker Desktop 4.x+
- From the project root (where docker-compose.yml lives):
```
docker compose up --build
```
- Services:
  - API: http://localhost:8000
  - DB (Postgres 16): localhost:5432 (user: postgres, pass: postgres, db: flexibleblog)
- The compose config mounts your code into the container and runs the Django dev server with autoreload. Migrations run automatically on start.
- Create a superuser (optional):
```
docker compose exec backend python manage.py createsuperuser
```

Pre-commit
- pip install pre-commit && pre-commit install

Apps
- users: custom user fields (handle, role)
- posts: blog posts (no tags)
- authn: passwordless OTP + OAuth endpoints
- mediafiles: S3 presigned upload endpoints

Notes
- Settings are split into base/dev/prod under app/settings/
- CORS allows local frontend by default; set CORS_ALLOWED_ORIGINS in env for production

## Containerization & Deployment

Build and push the backend image to ECR (after deploying CDK to create the repo):

1) Get ECR repo URI from CDK output `EcrRepositoryUri`
2) Authenticate Docker to ECR:
```
aws ecr get-login-password --region us-east-1 \
  | docker login --username AWS --password-stdin $(aws sts get-caller-identity --query Account --output text).dkr.ecr.us-east-1.amazonaws.com
```
3) Build, tag, and push:
```
docker build -t flexible-blog-backend:latest .
docker tag flexible-blog-backend:latest <ECR_URI>:latest
docker push <ECR_URI>:latest
```
4) Deploy/refresh App Runner via CDK:
```
cd ../flexible-blog-infra
npm run deploy
```

Environment variables/secrets are wired by CDK (RDS host/port/db, AWS_S3_BUCKET, AWS_REGION, EMAIL_FROM). Database username/password are read from Secrets Manager.

For local Docker compose, key envs are passed inline:
- POSTGRES_HOST=db, POSTGRES_PORT=5432, POSTGRES_DB=flexibleblog, POSTGRES_USER=postgres, POSTGRES_PASSWORD=postgres
- ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0
- CORS_ALLOWED_ORIGINS=http://localhost:3000
