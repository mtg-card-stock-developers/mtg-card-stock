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
COPY apps/services/auth-service/package.json ./apps/services/auth-service/
RUN pnpm install
COPY . .
RUN pnpm --filter @mtg-card-stock/auth-service build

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
CMD ["sleep", "infinity"]
