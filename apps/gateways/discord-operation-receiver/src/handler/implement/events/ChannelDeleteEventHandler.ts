import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { DMChannel, NonThreadGuildBasedChannel } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IChannelDeleteEventHandler } from "../../interfaces/events/IChannelDeleteEventHandler.ts";

@injectable()
export class ChannelDeleteEventHandler implements IChannelDeleteEventHandler {
  readonly eventName = "channelDelete" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(
    channel: DMChannel | NonThreadGuildBasedChannel,
  ): Promise<void> {
    if (!("guild" in channel) || !channel.guild) return;
    this._logger.info(
      { guildId: channel.guild.id, channelId: channel.id },
      "Channel deleted",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        channel.guild.id,
      );
      if (communityId) {
        await this._backendApiClient.channelDeleteByCommunityIdAndClientId(
          communityId,
          channel.id,
        );
        this._logger.info(
          { guildId: channel.guild.id, channelId: channel.id },
          "Deleted channel data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: channel.guild.id, channelId: channel.id },
        "Failed to delete channel data",
      );
    }
  }
}
