import {
  resolveDatabaseConfig,
  resolveServerConfig,
} from "@mtg-card-stock/core/config";
import parsedConfigImport from "../../config/config.json" with { type: "json" };
import type { DatabaseConfig, ServerConfig } from "./ConfigTypes.ts";

export type { DatabaseConfig, ServerConfig } from "./ConfigTypes.ts";

export interface LocalJsonConfig {
  readonly server: ServerConfig;
  readonly database: DatabaseConfig;
}

const parsedConfig = parsedConfigImport as LocalJsonConfig;

export async function loadLocalConfig(
  configOverride?: LocalJsonConfig,
): Promise<LocalJsonConfig> {
  const [server, database] = await Promise.all([
    resolveServerConfig(parsedConfig.server, configOverride?.server),
    resolveDatabaseConfig(
      parsedConfig.database,
      "IDENTITY_DB_NAME",
      configOverride?.database,
    ),
  ]);

  return { server, database };
}
