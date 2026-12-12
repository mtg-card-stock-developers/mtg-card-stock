import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IGuildMemberRemoveEventHandler
  extends IEventHandler<"guildMemberRemove"> {}
