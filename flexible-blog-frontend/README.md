# Flexible Blog — Frontend

React + Next.js (TypeScript) with Tailwind CSS and daisyUI. Uses Toast UI Editor for a user-friendly Markdown experience. Deployed on AWS Amplify Hosting.

## Quick start

1. Install dependencies
```
npm install
```
2. Copy env
```
cp .env.local.example .env.local
```
3. Run dev
```
npm run dev
```

## Run with Docker (recommended for local dev)

From the project root (where `docker-compose.yml` lives):

```
docker compose up --build
```

This will start:
- Frontend (Next.js dev) on http://localhost:3000
- Backend (Django dev) on http://localhost:8000
- PostgreSQL 16 on localhost:5432 (user: postgres, pass: postgres, db: flexibleblog)

Code is mounted into the containers, so changes on your host reflect immediately. The API base URL is set via `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in the compose file.

Stop services with `Ctrl+C` or:
```
docker compose down
```

## Install Husky (first time only)
Husky installs via the `prepare` script, but if hooks are missing:
```
npx husky install
npx husky add .husky/pre-commit "npx lint-staged"
```

## Scripts
- `dev` — run Next.js dev server
- `build` — production build
- `start` — start production server
- `lint` — run ESLint
- `format` — run Prettier

## Pre-commit
Husky + lint-staged are configured. After `npm install`, Husky will be set up via the `prepare` script. Staged files will be linted/formatted on commit.

## Theming
Tailwind + daisyUI. Change or add themes in `tailwind.config.js` under the `daisyui.themes` array.
