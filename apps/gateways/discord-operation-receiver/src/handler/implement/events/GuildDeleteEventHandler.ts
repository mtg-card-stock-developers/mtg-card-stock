import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { Guild } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IGuildDeleteEventHandler } from "../../interfaces/events/IGuildDeleteEventHandler.ts";

@injectable()
export class GuildDeleteEventHandler implements IGuildDeleteEventHandler {
  readonly eventName = "guildDelete" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(guild: Guild): Promise<void> {
    this._logger.info(
      { guildId: guild.id, guildName: guild.name },
      "Bot removed from guild",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(guild.id);
      if (communityId) {
        await this._backendApiClient.messageDeleteByCommunityId(communityId);
        await this._backendApiClient.channelDeleteByCommunityId(communityId);
        await this._backendApiClient.userDeleteByCommunityId(communityId);
        await this._backendApiClient.roleDeleteByCommunityId(communityId);
        await this._backendApiClient.communityDelete(guild.id);
        this._logger.info(
          { guildId: guild.id, communityId },
          "Deleted community data successfully",
        );
      } else {
        this._logger.info(
          { guildId: guild.id },
          "Community not found for deleted guild",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: guild.id },
        "Failed to delete guild data",
      );
    }
  }
}
