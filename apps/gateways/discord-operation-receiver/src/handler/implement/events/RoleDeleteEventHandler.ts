import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { Role } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IRoleDeleteEventHandler } from "../../interfaces/events/IRoleDeleteEventHandler.ts";

@injectable()
export class RoleDeleteEventHandler implements IRoleDeleteEventHandler {
  readonly eventName = "roleDelete" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(role: Role): Promise<void> {
    this._logger.info(
      { guildId: role.guild.id, roleId: role.id },
      "Role deleted",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        role.guild.id,
      );
      if (communityId) {
        await this._backendApiClient.roleDeleteByCommunityIdAndClientId(
          communityId,
          role.id,
        );
        this._logger.info(
          { guildId: role.guild.id, roleId: role.id },
          "Deleted role data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: role.guild.id, roleId: role.id },
        "Failed to delete role data",
      );
    }
  }
}
