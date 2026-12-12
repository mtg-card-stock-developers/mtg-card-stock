import type { BotCredentials } from "@mtg-card-stock/core/entities/dto";
import type { Client } from "discord.js";

export interface IBotClient {
  readonly client: Client;
  start(credentials?: BotCredentials): Promise<void>;
  destroy(): void;
}
