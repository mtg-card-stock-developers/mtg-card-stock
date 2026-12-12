import type { DiscordCommandDef } from "@mtg-card-stock/discord-shared/config";

export type {
  DiscordBotClientOptions,
  DiscordCommandDef,
  DiscordConfig,
  GrpcConfig,
  LocalBotJsonConfig,
  ResolvedDiscordBotConfig,
} from "@mtg-card-stock/discord-shared/config";

export type DiscordCommandsMap = {
  readonly WAIWAI: DiscordCommandDef;
  readonly ROLE_CREATE: DiscordCommandDef;
  readonly ROLE_DELETE: DiscordCommandDef;
  readonly ROLE_PERM: DiscordCommandDef;
  readonly ROLE_BIND: DiscordCommandDef;
  readonly ROLE_SYSBIND: DiscordCommandDef;
  readonly FEATURE_TOGGLE: DiscordCommandDef;
};
