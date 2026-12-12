import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type {
  Message,
  OmitPartialGroupDMChannel,
  PartialMessage,
} from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IMessageDeleteEventHandler } from "../../interfaces/events/IMessageDeleteEventHandler.ts";

@injectable()
export class MessageDeleteEventHandler implements IMessageDeleteEventHandler {
  readonly eventName = "messageDelete" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(
    message: OmitPartialGroupDMChannel<Message | PartialMessage>,
  ): Promise<void> {
    if (!message.guildId) return;
    this._logger.info(
      { guildId: message.guildId, messageId: message.id },
      "Message deleted",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        message.guildId,
      );
      if (communityId) {
        await this._backendApiClient.messageDeleteByCommunityIdAndClientId(
          communityId,
          message.id,
        );
        this._logger.info(
          { guildId: message.guildId, messageId: message.id },
          "Deleted message data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: message.guildId, messageId: message.id },
        "Failed to delete message data",
      );
    }
  }
}
