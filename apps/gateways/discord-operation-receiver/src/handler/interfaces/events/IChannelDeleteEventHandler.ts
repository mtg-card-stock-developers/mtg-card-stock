import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IChannelDeleteEventHandler
  extends IEventHandler<"channelDelete"> {}
