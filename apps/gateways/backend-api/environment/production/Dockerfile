############################
# build stage
############################
FROM node:24-trixie-slim AS builder
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable \
    && corepack prepare pnpm@10.11.0 --activate
COPY package.json pnpm-workspace.yaml ./
COPY pnpm-lock.yaml* ./
COPY packages/ ./packages/
COPY apps/gateways/backend-api/package.json ./apps/gateways/backend-api/
RUN pnpm install
COPY tsconfig.json ./
COPY apps/gateways/backend-api/ ./apps/gateways/backend-api/
RUN pnpm --filter @mtg-card-stock/backend-api build

############################
# runtime stage
############################
FROM gcr.io/distroless/nodejs24-debian13:nonroot
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/gateways/backend-api/dist ./apps/gateways/backend-api/dist
COPY --from=builder /app/apps/gateways/backend-api/package.json ./apps/gateways/backend-api/package.json
COPY --from=builder /app/apps/gateways/backend-api/node_modules ./apps/gateways/backend-api/node_modules
CMD ["apps/gateways/backend-api/dist/main.js"]
