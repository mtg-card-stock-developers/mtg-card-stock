import type { Guild } from "discord.js";

export interface IGuildSyncService {
  syncGuildData(guild: Guild): Promise<void>;
}
