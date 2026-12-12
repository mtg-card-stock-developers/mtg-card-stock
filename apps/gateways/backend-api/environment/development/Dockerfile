FROM node:24-trixie-slim
ENV NODE_ENV=development
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable \
    && corepack prepare pnpm@10.11.0 --activate
# Copy workspace root config
COPY package.json pnpm-workspace.yaml ./
COPY pnpm-lock.yaml* ./
# Copy shared packages
COPY packages/ ./packages/
# Copy service package.json for dependency resolution
COPY apps/gateways/backend-api/package.json ./apps/gateways/backend-api/
RUN pnpm install
# Copy root tsconfig and service source
COPY tsconfig.json ./
COPY apps/gateways/backend-api/ ./apps/gateways/backend-api/
RUN pnpm --filter @mtg-card-stock/backend-api build
CMD ["pnpm", "--filter", "@mtg-card-stock/backend-api", "dev"]
