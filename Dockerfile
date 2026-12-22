# TixOza web app: Next.js production image.
#
#   docker build -t tixoza-web .
#   docker run -p 3000:3000 tixoza-web
#
# NEXT_PUBLIC_* values are baked into the JavaScript at build time, so pass them as build args
# (docker compose reads them from .env). Changing them later needs a rebuild, not just a restart.

ARG NODE_VERSION=24-alpine

# 1. Install dependencies from the lockfile only, so this layer is cached until package*.json changes.
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
# Not `npm ci`: npm can't record the Linux-only WebAssembly helpers (@emnapi/*) that Tailwind's optional packages
# bundle, so a lockfile made on Windows never passes ci's strict check. `npm install` keeps the locked versions and
# adds only those missing helpers.
RUN npm install --no-audit --no-fund

# 2. Build the app.
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_BASE_URL=https://tixoza.com/api/
ARG NEXT_PUBLIC_API_MOCK=0
# 1 = drop the HTTPS-only headers, for running the image over plain http://localhost. Leave 0 in production.
ARG SERVE_OVER_HTTP=0
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_API_MOCK=$NEXT_PUBLIC_API_MOCK \
    SERVE_OVER_HTTP=$SERVE_OVER_HTTP \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 3. Run: only the standalone server, static files and public/, as a non-root user.
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "server.js"]
