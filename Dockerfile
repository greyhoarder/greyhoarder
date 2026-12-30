# syntax=docker/dockerfile:1

ARG NODE_IMAGE=node:24-bookworm-slim

# Manifests only, so changed source code doesn't trigger a new install.
FROM ${NODE_IMAGE} AS manifests
WORKDIR /app
# The repository requires npm 12; the Node image ships an older one.
RUN npm install --global npm@12
COPY --parents .npmrc package.json package-lock.json apps/*/package.json libs/*/package.json tests/*/package.json ./

FROM manifests AS build
RUN --mount=type=cache,target=/root/.npm npm ci
COPY --parents apps libs/domain libs/protocol ./
RUN npm run build

FROM manifests AS production-dependencies
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev \
  --workspace @greyhoarder/server \
  --workspace @greyhoarder/domain \
  --workspace @greyhoarder/protocol

FROM ${NODE_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV WEB_APP_DIR=/app/apps/client/dist/client/browser

COPY --from=production-dependencies /app ./
COPY --from=build --parents /app/./apps/*/dist /app/./libs/*/dist ./
COPY --parents libs/catalog/LICENSE libs/catalog/factions libs/catalog/kits libs/catalog/paints ./

# Photos and profile pictures; a new volume inherits the owner, so the server can write to it.
RUN install -d -o node -g node /var/lib/greyhoarder

USER node
EXPOSE 3000
CMD ["node", "apps/server/dist/main.js"]
