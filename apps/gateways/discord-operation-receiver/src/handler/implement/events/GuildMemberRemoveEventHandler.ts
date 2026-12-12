import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { GuildMember, PartialGuildMember } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IGuildMemberRemoveEventHandler } from "../../interfaces/events/IGuildMemberRemoveEventHandler.ts";

@injectable()
export class GuildMemberRemoveEventHandler
  implements IGuildMemberRemoveEventHandler
{
  readonly eventName = "guildMemberRemove" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(member: GuildMember | PartialGuildMember): Promise<void> {
    this._logger.info(
      { guildId: member.guild.id, userId: member.id },
      "User removed from guild",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        member.guild.id,
      );
      if (communityId) {
        await this._backendApiClient.userDeleteByCommunityIdAndClientId(
          communityId,
          member.id,
        );
        this._logger.info(
          { guildId: member.guild.id, userId: member.id },
          "Deleted user data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: member.guild.id, userId: member.id },
        "Failed to delete user data",
      );
    }
  }
}
