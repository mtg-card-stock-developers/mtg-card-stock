import type { ClientEvents } from "discord.js";

export interface IEventHandler<
  K extends keyof ClientEvents = keyof ClientEvents,
> {
  readonly eventName: K;
  readonly once?: boolean;
  execute(...args: ClientEvents[K]): Promise<void> | void;
}
