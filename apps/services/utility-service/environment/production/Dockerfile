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
COPY apps/services/utility-service/package.json ./apps/services/utility-service/
RUN pnpm install
COPY tsconfig.json ./
COPY apps/services/utility-service/ ./apps/services/utility-service/
RUN pnpm --filter @mtg-card-stock/utility-service build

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
COPY --from=builder /app/apps/services/utility-service/dist ./apps/services/utility-service/dist
COPY --from=builder /app/apps/services/utility-service/package.json ./apps/services/utility-service/package.json
COPY --from=builder /app/apps/services/utility-service/node_modules ./apps/services/utility-service/node_modules
CMD ["apps/services/utility-service/dist/main.js"]
