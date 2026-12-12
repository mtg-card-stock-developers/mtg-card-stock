import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IChannelCreateEventHandler
  extends IEventHandler<"channelCreate"> {}
