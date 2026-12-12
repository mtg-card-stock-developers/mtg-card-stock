import type { Guild } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IGuildSyncService } from "../../../service/interfaces/IGuildSyncService.ts";
import type { IGuildCreateEventHandler } from "../../interfaces/events/IGuildCreateEventHandler.ts";

@injectable()
export class GuildCreateEventHandler implements IGuildCreateEventHandler {
  readonly eventName = "guildCreate" as const;

  constructor(
    @inject(DI_TYPES.GuildSyncService)
    private readonly _guildSyncService: IGuildSyncService,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(guild: Guild): Promise<void> {
    this._logger.info(
      { guildId: guild.id, guildName: guild.name },
      "Bot joined new guild",
    );
    try {
      await this._guildSyncService.syncGuildData(guild);
    } catch (error) {
      this._logger.error(
        { err: error, guildId: guild.id },
        "Failed to sync new guild",
      );
    }
  }
}
