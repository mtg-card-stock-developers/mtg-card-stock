import {
  ChannelType as CoreChannelType,
  RoleCategoryType,
  ServiceType,
  UserType,
} from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { Guild } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../DITypes.ts";
import type { IGuildSyncService } from "../interfaces/IGuildSyncService.ts";

const GENERAL_ROLE_CATEGORY = new RoleCategoryType(0);

@injectable()
export class GuildSyncService implements IGuildSyncService {
  constructor(
    @inject(DI_TYPES.BackendApiClient)
    private readonly _backendApiClient: IBackendApiClient,
    @inject(DI_TYPES.Logger) private readonly _logger: Logger,
  ) {}

  async syncGuildData(guild: Guild): Promise<void> {
    this._logger.info({ guildId: guild.id }, "Starting guild data sync");

    // 1. Create Community
    let communityId: number | undefined;
    try {
      communityId = await this._backendApiClient.communityGetId(guild.id);
      if (!communityId) {
        communityId = await this._backendApiClient.communityCreate(guild.id);
        this._logger.info(
          { guildId: guild.id, communityId },
          "Created new community",
        );
      }
    } catch (err) {
      this._logger.error(
        { err, guildId: guild.id },
        "Failed to create/get community",
      );
      return; // Cannot proceed without communityId
    }

    const discordClientType = ServiceType.Discord.getValue();

    // 2. Sync Roles
    try {
      const roles = guild.roles.cache;
      const roleEntries = roles.map((role) => ({
        clientType: discordClientType,
        clientId: BigInt(role.id),
        communityId: communityId as number,
        roleType: GENERAL_ROLE_CATEGORY.getValue(),
      }));
      if (roleEntries.length > 0) {
        await this._backendApiClient.roleBulkCreate(roleEntries);
        this._logger.info(
          { guildId: guild.id, count: roleEntries.length },
          "Synced roles",
        );
      }
    } catch (err) {
      this._logger.error({ err, guildId: guild.id }, "Failed to sync roles");
    }

    // 3. Sync Channels
    try {
      const channels = guild.channels.cache;
      const channelEntries = channels.map((channel) => ({
        clientType: discordClientType,
        clientId: BigInt(channel.id),
        communityId: communityId as number,
        channelType: CoreChannelType.fromDiscordChannelType(
          channel.type,
        ).getValue(),
      }));
      if (channelEntries.length > 0) {
        await this._backendApiClient.channelBulkCreate(channelEntries);
        this._logger.info(
          { guildId: guild.id, count: channelEntries.length },
          "Synced channels",
        );
      }
    } catch (err) {
      this._logger.error({ err, guildId: guild.id }, "Failed to sync channels");
    }

    // 4. Sync Users
    try {
      const members = await guild.members.fetch();
      const userEntries = members.map((member) => ({
        clientType: discordClientType,
        clientId: BigInt(member.id),
        userType: member.user.bot
          ? UserType.Bot.getValue()
          : UserType.User.getValue(),
        communityId: communityId as number,
      }));
      if (userEntries.length > 0) {
        await this._backendApiClient.userBulkCreate(userEntries);
        this._logger.info(
          { guildId: guild.id, count: userEntries.length },
          "Synced users",
        );
      }
    } catch (err) {
      this._logger.error({ err, guildId: guild.id }, "Failed to sync users");
    }
  }
}
