FROM node:24-trixie-slim
ENV NODE_ENV=development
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
CMD ["pnpm", "--filter", "@mtg-card-stock/utility-service", "dev"]
