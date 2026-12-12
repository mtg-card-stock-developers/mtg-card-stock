import { ServiceType, UserType } from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { GuildMember } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IGuildMemberAddEventHandler } from "../../interfaces/events/IGuildMemberAddEventHandler.ts";

@injectable()
export class GuildMemberAddEventHandler implements IGuildMemberAddEventHandler {
  readonly eventName = "guildMemberAdd" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(member: GuildMember): Promise<void> {
    this._logger.info(
      { guildId: member.guild.id, userId: member.id },
      "User joined guild",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        member.guild.id,
      );
      if (communityId) {
        await this._backendApiClient.userBulkCreate([
          {
            clientType: ServiceType.Discord.getValue(),
            clientId: BigInt(member.id),
            userType: member.user.bot
              ? UserType.Bot.getValue()
              : UserType.User.getValue(),
            communityId,
          },
        ]);
        this._logger.info(
          { guildId: member.guild.id, userId: member.id },
          "Created user data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: member.guild.id, userId: member.id },
        "Failed to create user data",
      );
    }
  }
}
