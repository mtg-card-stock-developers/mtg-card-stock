import type { GrpcServerStartDto } from "../entities/dto/GrpcServerStartDto.js";
import { GrpcPort } from "../entities/vo/GrpcPort.js";
import { TlsCertPath } from "../entities/vo/TlsCertPath.js";
import { TlsKeyPath } from "../entities/vo/TlsKeyPath.js";
import { getConfig } from "./configProvider.js";

export const VALID_LOG_LEVELS = new Set([
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
] as const);

export interface BaseServerConfig {
  grpcPort: number;
  logLevel: string;
  useTls: boolean;
  tlsCertPath?: string;
  tlsKeyPath?: string;
}

export interface DatabaseConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit?: number;
  queueLimit?: number;
}

export function validateServerConfig(server: BaseServerConfig): void {
  const { grpcPort, logLevel, tlsCertPath, tlsKeyPath } = server;
  if (!Number.isInteger(grpcPort) || grpcPort < 1 || grpcPort > 65535) {
    throw new Error(
      `Invalid GRPC_PORT: "${grpcPort}". Must be an integer between 1 and 65535.`,
    );
  }
  if (!VALID_LOG_LEVELS.has(logLevel as never)) {
    throw new Error(
      `Invalid LOG_LEVEL: "${logLevel}". Must be one of: ${[...VALID_LOG_LEVELS].join(", ")}.`,
    );
  }
  const hasCert = Boolean(tlsCertPath);
  const hasKey = Boolean(tlsKeyPath);
  if (hasCert !== hasKey) {
    throw new Error(
      "Invalid TLS config: tlsCertPath and tlsKeyPath must both be set or both be omitted.",
    );
  }
}

export async function resolveServerConfig<T extends BaseServerConfig>(
  defaults: T,
  override?: T,
): Promise<T> {
  if (override) {
    validateServerConfig(override);
    return { ...override };
  }

  const [envPort, envLogLevel, envUseTls, envCertPath, envKeyPath] =
    await Promise.all([
      getConfig("GRPC_PORT"),
      getConfig("LOG_LEVEL"),
      getConfig("USE_TLS"),
      getConfig("TLS_CERT_PATH"),
      getConfig("TLS_KEY_PATH"),
    ]);

  const resolved: T = {
    ...defaults,
    grpcPort: envPort !== undefined ? Number(envPort) : defaults.grpcPort,
    logLevel: envLogLevel ?? defaults.logLevel,
    useTls: envUseTls !== undefined ? envUseTls === "true" : defaults.useTls,
    tlsCertPath: envCertPath || defaults.tlsCertPath,
    tlsKeyPath: envKeyPath || defaults.tlsKeyPath,
  };

  validateServerConfig(resolved);
  return resolved;
}

export async function resolveDatabaseConfig<T extends DatabaseConnectionConfig>(
  defaults: T,
  serviceDbEnvKey?: string,
  override?: T,
): Promise<T> {
  if (override) {
    return { ...override };
  }

  const [
    envHost,
    envPort,
    envUser,
    envMysqlUser,
    envPassword,
    envMysqlPassword,
    envServiceDbName,
    envGenericDbName,
  ] = await Promise.all([
    getConfig("DB_HOST"),
    getConfig("DB_PORT"),
    getConfig("DB_USER"),
    getConfig("MYSQL_USER"),
    getConfig("DB_PASSWORD"),
    getConfig("MYSQL_PASSWORD"),
    serviceDbEnvKey ? getConfig(serviceDbEnvKey) : Promise.resolve(undefined),
    getConfig("DB_NAME"),
  ]);

  const port =
    envPort !== undefined ? Number.parseInt(envPort, 10) : defaults.port;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `Invalid DB_PORT: "${port}". Must be an integer between 1 and 65535.`,
    );
  }

  const user = envUser ?? envMysqlUser ?? defaults.user;
  const password = envPassword ?? envMysqlPassword ?? defaults.password;
  const database = envServiceDbName || envGenericDbName || defaults.database;

  return {
    ...defaults,
    host: envHost || defaults.host,
    port,
    user,
    password,
    database,
  };
}

export function buildGrpcServerStartDto(
  serverConfig: BaseServerConfig,
): GrpcServerStartDto {
  return {
    port: new GrpcPort(serverConfig.grpcPort),
    tlsCertPath: serverConfig.tlsCertPath
      ? new TlsCertPath(serverConfig.tlsCertPath)
      : undefined,
    tlsKeyPath: serverConfig.tlsKeyPath
      ? new TlsKeyPath(serverConfig.tlsKeyPath)
      : undefined,
  };
}
