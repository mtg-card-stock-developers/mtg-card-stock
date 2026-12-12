import {
  RoleCategoryType,
  ServiceType,
} from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { Role } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import type { IRoleCreateEventHandler } from "../../interfaces/events/IRoleCreateEventHandler.ts";

const GENERAL_ROLE_CATEGORY = new RoleCategoryType(0);

@injectable()
export class RoleCreateEventHandler implements IRoleCreateEventHandler {
  readonly eventName = "roleCreate" as const;

  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async execute(role: Role): Promise<void> {
    this._logger.info(
      { guildId: role.guild.id, roleId: role.id },
      "Role created",
    );
    try {
      const communityId = await this._backendApiClient.communityGetId(
        role.guild.id,
      );
      if (communityId) {
        await this._backendApiClient.roleBulkCreate([
          {
            clientType: ServiceType.Discord.getValue(),
            clientId: BigInt(role.id),
            communityId,
            roleType: GENERAL_ROLE_CATEGORY.getValue(),
          },
        ]);
        this._logger.info(
          { guildId: role.guild.id, roleId: role.id },
          "Created role data successfully",
        );
      }
    } catch (error) {
      this._logger.error(
        { err: error, guildId: role.guild.id, roleId: role.id },
        "Failed to create role data",
      );
    }
  }
}
