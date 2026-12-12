import { PROTO_DIR } from "@mtg-card-stock/contracts/paths";
import { getConfig, VALID_LOG_LEVELS } from "@mtg-card-stock/core/config";
import type { ClientOptions } from "discord.js";
import type { Container } from "inversify";
import type { Logger } from "pino";
import { SHARED_DI_TYPES } from "../DITypes.js";
import type { IBotClient } from "../router/interfaces/IBotClient.js";

export interface DiscordConfig {
  readonly botToken: string;
  readonly clientId: string;
}

export interface GrpcConfig {
  readonly backendApiUrl: string;
  readonly useTls: boolean;
  readonly timeoutMs: number;
  readonly protoFileName: string;
  /** protoBasePath is dynamically computed, not in JSON */
  readonly protoBasePath: string;
  readonly adminApiKey?: string;
}

export type DiscordCommandDef = {
  readonly name: string;
  readonly description: string;
};

export interface DiscordBotClientOptions {
  readonly intents: ClientOptions["intents"];
  readonly partials?: ClientOptions["partials"];
}

export interface LocalBotJsonConfig {
  readonly discord: DiscordConfig;
  readonly grpc: Omit<GrpcConfig, "protoBasePath" | "adminApiKey"> & {
    readonly adminApiKey?: string;
  };
}

export interface ResolveDiscordBotConfigOptions {
  readonly defaults: LocalBotJsonConfig;
  readonly botTokenEnvKeys: readonly string[];
  readonly clientIdEnvKeys: readonly string[];
  readonly includeAdminApiKey?: boolean;
  readonly defaultLogLevel?: string;
  readonly protoBasePath?: string;
}

export interface ResolvedDiscordBotConfig {
  readonly discord: DiscordConfig;
  readonly grpc: GrpcConfig;
  readonly logLevel: string;
}

async function resolveFirstConfigValue(
  keys: readonly string[],
  fallback: string,
): Promise<string> {
  const values = await Promise.all(keys.map((key) => getConfig(key)));
  for (const val of values) {
    if (val !== undefined && val !== "") {
      return val;
    }
  }
  return fallback;
}

/**
 * Discord Gateway Bot 共通の非同期設定リゾルバ。
 * `@mtg-card-stock/core/config` の `getConfig` を通じて環境変数または Secret Manager から解決する。
 */
export async function resolveDiscordBotConfig(
  options: ResolveDiscordBotConfigOptions,
): Promise<ResolvedDiscordBotConfig> {
  const {
    defaults,
    botTokenEnvKeys,
    clientIdEnvKeys,
    includeAdminApiKey = false,
    defaultLogLevel = "info",
    protoBasePath = PROTO_DIR,
  } = options;

  const [
    botToken,
    clientId,
    envBackendApiUrl,
    envUseTls,
    envTimeoutMs,
    envLogLevel,
    envAdminApiKey,
  ] = await Promise.all([
    resolveFirstConfigValue(botTokenEnvKeys, defaults.discord.botToken),
    resolveFirstConfigValue(clientIdEnvKeys, defaults.discord.clientId),
    getConfig("BACKEND_API_URL"),
    getConfig("USE_TLS"),
    getConfig("GRPC_TIMEOUT_MS"),
    getConfig("LOG_LEVEL"),
    includeAdminApiKey
      ? getConfig("ADMIN_API_KEY")
      : Promise.resolve(undefined),
  ]);

  const timeoutMs =
    envTimeoutMs !== undefined && envTimeoutMs !== ""
      ? Number(envTimeoutMs)
      : defaults.grpc.timeoutMs;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error(
      `Invalid GRPC_TIMEOUT_MS: "${envTimeoutMs}". Must be a positive number.`,
    );
  }

  const logLevel = envLogLevel || defaultLogLevel;
  if (!VALID_LOG_LEVELS.has(logLevel as never)) {
    throw new Error(
      `Invalid LOG_LEVEL: "${logLevel}". Must be one of: ${[...VALID_LOG_LEVELS].join(", ")}.`,
    );
  }

  const adminApiKey = envAdminApiKey ?? defaults.grpc.adminApiKey;

  return {
    discord: {
      botToken,
      clientId,
    },
    grpc: {
      backendApiUrl: envBackendApiUrl || defaults.grpc.backendApiUrl,
      useTls:
        envUseTls !== undefined ? envUseTls === "true" : defaults.grpc.useTls,
      timeoutMs,
      protoFileName: defaults.grpc.protoFileName,
      protoBasePath,
      ...(adminApiKey !== undefined ? { adminApiKey } : {}),
    },
    logLevel,
  };
}

export interface RunBotBootstrapOptions {
  readonly botName: string;
  readonly createContainer: () => Promise<Container>;
}

/**
 * Discord Gateway Bot 共通の起動および Graceful Shutdown ブートストラップ。
 */
export async function runBotBootstrap(
  options: RunBotBootstrapOptions,
): Promise<void> {
  const { botName, createContainer } = options;
  const container = await createContainer();
  const logger = container.get<Logger>(SHARED_DI_TYPES.Logger);

  process.on("unhandledRejection", (reason: unknown) => {
    logger.fatal({ err: reason }, `[${botName}] Unhandled Rejection`);
    process.exit(1);
  });

  process.on("uncaughtException", (error: Error) => {
    logger.fatal({ err: error }, `[${botName}] Uncaught Exception`);
    process.exit(1);
  });

  let botClient: IBotClient | null = null;

  try {
    const discordConfig = container.get<DiscordConfig>(
      SHARED_DI_TYPES.DiscordConfig,
    );
    botClient = container.get<IBotClient>(SHARED_DI_TYPES.BotClient);
    await botClient.start({
      token: discordConfig.botToken,
      clientId: discordConfig.clientId,
    });
  } catch (error: unknown) {
    logger.fatal({ err: error }, `[${botName}] Failed to start bot`);
    process.exit(1);
  }

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`[${botName}] Received ${signal}, shutting down...`);
    try {
      botClient?.destroy();
      logger.info(`[${botName}] Shutdown complete`);
      process.exit(0);
    } catch (err) {
      logger.error({ err }, `[${botName}] Error during shutdown`);
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
