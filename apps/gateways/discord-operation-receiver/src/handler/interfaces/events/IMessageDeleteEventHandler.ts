import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IMessageDeleteEventHandler
  extends IEventHandler<"messageDelete"> {}
