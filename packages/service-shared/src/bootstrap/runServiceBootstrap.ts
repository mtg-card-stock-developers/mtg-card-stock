import {
  type BaseServerConfig,
  buildGrpcServerStartDto,
} from "@mtg-card-stock/core/config";
import type { Container } from "inversify";
import type { Pool } from "mysql2/promise";
import type { Logger } from "pino";
import type { IGrpcServer } from "../grpc/interfaces/IGrpcServer.js";
import { CommonTypes, RepoTypes, ServerTypes } from "./DIContainerTypes.js";

export interface RunServiceBootstrapOptions {
  serviceName: string;
  createContainer: () => Promise<Container>;
}

/**
 * 全マイクロサービス・BFF 共通の起動および Graceful Shutdown ブートストラップ。
 */
export async function runServiceBootstrap(
  options: RunServiceBootstrapOptions,
): Promise<void> {
  const { serviceName, createContainer } = options;
  const container = await createContainer();
  const logger = container.get<Logger>(CommonTypes.Logger);
  const serverConfig = container.get<BaseServerConfig>(
    CommonTypes.ServerConfig,
  );
  const server = container.get<IGrpcServer>(ServerTypes.GrpcServer);
  const pool = container.isBound(RepoTypes.ConnectionPool)
    ? container.get<Pool>(RepoTypes.ConnectionPool)
    : undefined;

  process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, `[${serviceName}] Unhandled Rejection`);
    process.exit(1);
  });

  process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, `[${serviceName}] Uncaught Exception`);
    process.exit(1);
  });

  const startDto = buildGrpcServerStartDto(serverConfig);
  await server.start(startDto);

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`[${serviceName}] Received ${signal}, shutting down...`);
    try {
      await server.stop();
      if (pool) {
        await pool.end();
      }
      logger.info(`[${serviceName}] Shutdown complete`);
      process.exit(0);
    } catch (err) {
      logger.error({ err }, `[${serviceName}] Error during shutdown`);
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}
