import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import { BotFeaturesConst } from "@mtg-card-stock/core/entities/constants";
import {
  CommandCategoryType,
  CommandType,
} from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { ICommandPresenter } from "@mtg-card-stock/discord-shared/presenter";
import {
  type ICommandPermissionGuard,
  type IResultMessageFormatter,
  isDomainAppError,
} from "@mtg-card-stock/discord-shared/utils";
import type { CacheType, ChatInputCommandInteraction } from "discord.js";
import { SlashCommandBuilder } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import { DISCORD_COMMANDS } from "../../../infrastructure/config/Loaders.ts";
import type { IRoleCreateHandler } from "../../interfaces/commands/IRoleCreateHandler.ts";
import { replyPermissionDenied } from "./interactionHelpers.ts";

@injectable()
export class RoleCreateHandler implements IRoleCreateHandler {
  readonly featureName = BotFeaturesConst.Names.ROLE;

  @inject(DI_TYPES.CommandPresenter)
  private readonly presenter!: ICommandPresenter;

  @inject(DI_TYPES.BackendApiClient)
  private readonly backendApiClient!: IBackendApiClient;

  @inject(DI_TYPES.CommandPermissionGuard)
  private readonly permissionGuard!: ICommandPermissionGuard;

  @inject(DI_TYPES.ResultMessageFormatter)
  private readonly resultMessageFormatter!: IResultMessageFormatter;

  @inject(DI_TYPES.Logger)
  private readonly logger!: Logger;

  private readonly _commandDefinition = new SlashCommandBuilder()
    .setName(DISCORD_COMMANDS.ROLE_CREATE.name)
    .setDescription(DISCORD_COMMANDS.ROLE_CREATE.description)
    .addStringOption((option) =>
      option
        .setName("name")
        .setDescription(MESSAGES.ja.ROLE_CREATE.OPTION_NAME_DESCRIPTION)
        .setRequired(true),
    );

  get commandDefinition(): SlashCommandBuilder {
    return this._commandDefinition as SlashCommandBuilder;
  }

  async handle(
    interaction: ChatInputCommandInteraction<CacheType>,
  ): Promise<void> {
    try {
      await interaction.deferReply();
    } catch (deferError) {
      this.logger.error(
        { err: deferError },
        "deferReply failed in RoleCreateHandler",
      );
      try {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.COMMON.COMMAND_START_FAILED,
        });
      } catch (replyErr) {
        this.logger.error({ err: replyErr }, "Fallback reply also failed");
      }
      return;
    }

    if (!interaction.guildId) {
      await this.presenter.replyError(interaction, {
        content: MESSAGES.ja.COMMON.GUILD_REQUIRED,
      });
      return;
    }

    const checkResult = await this.permissionGuard.check(
      interaction,
      CommandCategoryType.Role.getValue(),
      CommandType.RoleCreate.getValue(),
    );

    if (!checkResult.hasPermission) {
      await replyPermissionDenied(
        this.presenter,
        interaction,
        checkResult.reason,
      );
      return;
    }

    const communityId = checkResult.communityId;
    if (!communityId) {
      await this.presenter.replyError(interaction, {
        content: MESSAGES.ja.COMMON.COMMUNITY_NOT_REGISTERED,
      });
      return;
    }

    try {
      const name = interaction.options.getString("name", true);
      const result = await this.backendApiClient.createCustomRole(
        communityId,
        name,
      );

      const msg = this.resultMessageFormatter.format(
        result,
        MESSAGES.ja.ROLE_CREATE.SUCCESS,
        MESSAGES.ja.ROLE_CREATE.FAILED,
      );

      if (result.ok) {
        await this.presenter.reply(interaction, { content: msg });
      } else {
        await this.presenter.replyError(interaction, { content: msg });
      }
    } catch (error) {
      if (isDomainAppError(error)) {
        const msg = this.resultMessageFormatter.formatError(
          error,
          MESSAGES.ja.ROLE_CREATE.FAILED,
        );
        await this.presenter.replyError(interaction, { content: msg });
        return;
      }

      this.logger.error({ err: error }, "RoleCreate command failed");
      try {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
        });
      } catch (replyErr) {
        this.logger.error(
          { err: replyErr },
          "Failed to send error reply after RoleCreate failure",
        );
      }
    }
  }
}
