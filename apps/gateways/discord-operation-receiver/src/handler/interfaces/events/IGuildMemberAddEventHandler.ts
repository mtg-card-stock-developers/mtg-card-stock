import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IGuildMemberAddEventHandler
  extends IEventHandler<"guildMemberAdd"> {}
