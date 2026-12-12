############################
# build stage
############################
FROM node:24-trixie-slim AS builder
ENV NODE_ENV=testing
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable \
    && corepack prepare pnpm@10.11.0 --activate
COPY package.json pnpm-workspace.yaml ./
COPY pnpm-lock.yaml* ./
COPY packages/ ./packages/
COPY apps/gateways/discord-operation-receiver/package.json ./apps/gateways/discord-operation-receiver/
RUN pnpm install
COPY tsconfig.json ./
COPY apps/gateways/discord-operation-receiver/ ./apps/gateways/discord-operation-receiver/
RUN pnpm --filter @mtg-card-stock/discord-operation-receiver build

############################
# runtime stage
############################
FROM node:24-trixie-slim AS runtime
ENV NODE_ENV=testing
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable \
    && corepack prepare pnpm@10.11.0 --activate
COPY --from=builder /app/ ./
CMD ["pnpm", "--filter", "@mtg-card-stock/discord-operation-receiver", "test"]
