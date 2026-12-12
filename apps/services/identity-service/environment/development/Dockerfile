FROM node:24-trixie-slim
ENV NODE_ENV=development
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable \
    && corepack prepare pnpm@10.11.0 --activate
COPY package.json pnpm-workspace.yaml ./
COPY pnpm-lock.yaml* ./
COPY packages/ ./packages/
COPY apps/services/identity-service/package.json ./apps/services/identity-service/
RUN pnpm install
COPY tsconfig.json ./
COPY apps/services/identity-service/ ./apps/services/identity-service/
RUN pnpm --filter @mtg-card-stock/identity-service build
CMD ["pnpm", "--filter", "@mtg-card-stock/identity-service", "dev"]
