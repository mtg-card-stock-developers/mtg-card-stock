import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IGuildCreateEventHandler
  extends IEventHandler<"guildCreate"> {}
