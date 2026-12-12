import {
  type LocalBotJsonConfig,
  type ResolvedDiscordBotConfig,
  resolveDiscordBotConfig,
} from "@mtg-card-stock/discord-shared/config";
import parsedConfigImport from "../../config/config.json" with { type: "json" };
import discordCommandsImport from "../../config/discord-commands.json" with {
  type: "json",
};
import type { DiscordCommandsMap } from "./ConfigTypes.ts";

export type {
  DiscordBotClientOptions,
  DiscordCommandDef,
  DiscordCommandsMap,
  DiscordConfig,
  GrpcConfig,
  LocalBotJsonConfig,
  ResolvedDiscordBotConfig,
} from "./ConfigTypes.ts";

const parsedConfig = parsedConfigImport as LocalBotJsonConfig;

export async function loadLocalConfig(): Promise<ResolvedDiscordBotConfig> {
  return resolveDiscordBotConfig({
    defaults: parsedConfig,
    botTokenEnvKeys: ["DISCORD_OPERATION_BOT_TOKEN", "DISCORD_BOT_TOKEN"],
    clientIdEnvKeys: ["DISCORD_OPERATION_CLIENT_ID", "DISCORD_CLIENT_ID"],
    includeAdminApiKey: true,
  });
}

export function loadDiscordCommands(): DiscordCommandsMap {
  return discordCommandsImport as DiscordCommandsMap;
}

export const DISCORD_COMMANDS = loadDiscordCommands();
