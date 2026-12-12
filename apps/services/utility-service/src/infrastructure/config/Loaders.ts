import { resolveServerConfig } from "@mtg-card-stock/core/config";
import parsedConfigImport from "../../config/config.json" with { type: "json" };
import type { ServerConfig } from "./ConfigTypes.ts";

export type { ServerConfig } from "./ConfigTypes.ts";

export interface LocalJsonConfig {
  readonly server: ServerConfig;
}

const parsedConfig = parsedConfigImport as LocalJsonConfig;

export async function loadLocalConfig(
  configOverride?: LocalJsonConfig,
): Promise<LocalJsonConfig> {
  const server = await resolveServerConfig(
    parsedConfig.server,
    configOverride?.server,
  );
  return { server };
}
