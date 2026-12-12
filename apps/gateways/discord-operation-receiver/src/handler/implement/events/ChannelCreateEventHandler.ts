import {
  ChannelType as CoreChannelType,
  ServiceType,
} from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { NonThreadGuildBasedChannel } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IChannelCreateEventHandler } from "../../interfaces/events/IChannelCreateEventHandler.ts";

@injectable()
export class ChannelCreateEventHandler implements IChannelCreateEventHandler {
  readonly eventName = "channelCreate" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(channel: NonThreadGuildBasedChannel): Promise<void> {
    if (!("guild" in channel) || !channel.guild) return;
    this._logger.info(
      { guildId: channel.guild.id, channelId: channel.id },
      "Channel created",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        channel.guild.id,
      );
      if (communityId) {
        await this._backendApiClient.channelBulkCreate([
          {
            clientType: ServiceType.Discord.getValue(),
            clientId: BigInt(channel.id),
            communityId,
            channelType: CoreChannelType.fromDiscordChannelType(
              channel.type,
            ).getValue(),
          },
        ]);
        this._logger.info(
          { guildId: channel.guild.id, channelId: channel.id },
          "Created channel data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: channel.guild.id, channelId: channel.id },
        "Failed to create channel data",
      );
    }
  }
}
