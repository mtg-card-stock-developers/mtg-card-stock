import type { Client } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IGuildSyncService } from "../../../service/interfaces/IGuildSyncService.ts";
import type { IReadyEventHandler } from "../../interfaces/events/IReadyEventHandler.ts";

@injectable()
export class ReadyEventHandler implements IReadyEventHandler {
  readonly eventName = "ready" as const;
  readonly once = true;

  constructor(
    @inject(DI_TYPES.GuildSyncService)
    private readonly _guildSyncService: IGuildSyncService,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(readyClient: Client<true>): Promise<void> {
    this._logger.info({ user: readyClient.user.tag }, "Bot is ready!");

    const guilds = readyClient.guilds.cache;
    this._logger.info(
      { guildCount: guilds.size },
      "Starting data sync for existing guilds",
    );

    await Promise.allSettled(
      guilds.map(async (guild) => {
        try {
          await this._guildSyncService.syncGuildData(guild);
        } catch (error) {
          this._logger.error(
            { err: error, guildId: guild.id },
            "Failed to sync existing guild",
          );
        }
      }),
    );
  }
}
