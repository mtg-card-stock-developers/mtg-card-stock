import type { IEventHandler } from "@mtg-card-stock/discord-shared/router";

export interface IReadyEventHandler extends IEventHandler<"ready"> {}
