# syntax=docker/dockerfile:1
FROM node:20-alpine

WORKDIR /app

# Install OS deps (optional: git for some packages)
RUN apk add --no-cache libc6-compat

# Install dependencies first (better cache)
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* ./
RUN if [ -f package-lock.json ]; then npm ci; \
    elif [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
    elif [ -f pnpm-lock.yaml ]; then npm i -g pnpm && pnpm i --frozen-lockfile; \
    else npm install; fi

# Copy the rest of the app
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
