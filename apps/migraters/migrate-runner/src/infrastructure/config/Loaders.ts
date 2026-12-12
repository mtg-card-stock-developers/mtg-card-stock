import { resolveDatabaseConfig } from "@mtg-card-stock/core/config";
import parsedConfigImport from "../../config/config.json" with { type: "json" };
import type { DatabaseConfig } from "./ConfigTypes.js";

export type { DatabaseConfig } from "./ConfigTypes.js";

export interface LocalJsonConfig {
  readonly database: DatabaseConfig;
}

const parsedConfig = parsedConfigImport as LocalJsonConfig;

export async function loadLocalConfig(
  configOverride?: LocalJsonConfig,
): Promise<DatabaseConfig> {
  return resolveDatabaseConfig(
    parsedConfig.database,
    undefined,
    configOverride?.database,
  );
}
