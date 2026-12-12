import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IGuildDeleteEventHandler
  extends IEventHandler<"guildDelete"> {}
