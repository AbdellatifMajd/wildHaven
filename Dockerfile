# syntax=docker/dockerfile:1.7
# Wild Haven: public site (wildhaven.ma) + dashboard (admin.wildhaven.ma), one Next.js app.
#
#   runner   – the production server (server.js of the Next.js standalone output)
#   migrator – Prisma CLI: `prisma migrate deploy` (default) and `prisma db seed`
#
# The build never connects to the database: public pages read it at their first visit
# (BUILD_WITHOUT_DATABASE, src/components/site/data.ts).

ARG NODE_IMAGE=node:24-bookworm-slim

FROM ${NODE_IMAGE} AS base
# Prisma's query engine needs OpenSSL.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false
# prisma.config.ts requires DATABASE_URL to be set; the real one is given at run time.
ENV DATABASE_URL=mysql://build:build@localhost:3306/build

# ---------------------------------------------------------------- dependencies
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ---------------------------------------------------------------- build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Inlined into the client bundle and the proxy at build time.
ARG NEXT_PUBLIC_SITE_URL=https://wildhaven.ma
# Background of the maps; empty: OpenFreeMap (src/components/map/base-map.ts).
ARG NEXT_PUBLIC_MAP_STYLE_URL=
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_MAP_STYLE_URL=${NEXT_PUBLIC_MAP_STYLE_URL} \
    BUILD_WITHOUT_DATABASE=1
RUN npx prisma generate && npm run build

# ---------------------------------------------------------------- migrations / seed
FROM base AS migrator
COPY --from=deps /app/node_modules ./node_modules
COPY package.json prisma.config.ts ./
COPY prisma ./prisma
RUN npx prisma generate
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

# ---------------------------------------------------------------- production server
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# Uploaded images (src/lib/storage.ts). Mount a volume here to keep them.
RUN mkdir -p storage/uploads/blogs storage/uploads/experiences storage/uploads/site && chown -R node:node storage
# Resized photos (docker-compose.yml keeps them in a volume).
RUN mkdir -p .next/cache/images && chown -R node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
# Pages made at run time are made again after a restart: only the memory knew which ones were out of date.
CMD ["sh", "-c", "rm -rf .next/server/route-cache && exec node server.js"]
