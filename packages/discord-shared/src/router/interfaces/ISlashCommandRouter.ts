import type { Client } from "discord.js";

export interface ISlashCommandRouter {
  register(client: Client<boolean>): void;
}
