FROM node:24.24.0-bookworm-slim
# Chromium PDF için; Noto Arapça ve Kiril harfleri için yedek yazı tipi.
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium fonts-noto-core ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production CHROMIUM_PATH=/usr/bin/chromium
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev --workspace @telafi/api --no-audit --no-fund && npm cache clean --force
COPY packages/shared packages/shared
COPY apps/api apps/api
WORKDIR /app/apps/api
ARG SOURCE_COMMIT=
ENV SOURCE_COMMIT=$SOURCE_COMMIT
USER node
EXPOSE 8080
CMD ["node", "src/server.ts"]
