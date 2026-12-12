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
import type {
  CacheType,
  ChatInputCommandInteraction,
  MessageComponentInteraction,
} from "discord.js";
import {
  ActionRowBuilder,
  MessageFlags,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import { DISCORD_COMMANDS } from "../../../infrastructure/config/Loaders.ts";
import type { IRoleDeleteHandler } from "../../interfaces/commands/IRoleDeleteHandler.ts";
import {
  type AwaitableMessageTarget,
  awaitComponentOrTimeout,
  publishComponentSuccess,
  replyComponentError,
  replyPermissionDenied,
} from "./interactionHelpers.ts";

@injectable()
export class RoleDeleteHandler implements IRoleDeleteHandler {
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
    .setName(DISCORD_COMMANDS.ROLE_DELETE.name)
    .setDescription(DISCORD_COMMANDS.ROLE_DELETE.description);

  get commandDefinition(): SlashCommandBuilder {
    return this._commandDefinition as SlashCommandBuilder;
  }

  async handle(
    interaction: ChatInputCommandInteraction<CacheType>,
  ): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } catch (deferError) {
      this.logger.error(
        { err: deferError },
        "deferReply failed in RoleDeleteHandler",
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
      CommandType.RoleDelete.getValue(),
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

    let latestComponent: MessageComponentInteraction<CacheType> | null = null;

    try {
      const customRoles =
        await this.backendApiClient.getAllCustomRoles(communityId);
      if (!customRoles || customRoles.length === 0) {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.ROLE_DELETE.NOT_FOUND,
        });
        return;
      }

      const customRoleSelect = new StringSelectMenuBuilder()
        .setCustomId("customRoleSelect")
        .setPlaceholder(MESSAGES.ja.ROLE_DELETE.SELECT_PLACEHOLDER)
        .addOptions(
          customRoles.map((role) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(role.name)
              .setValue(String(role.id))
              .setDescription(`ID: ${role.id}`),
          ),
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        customRoleSelect,
      );

      const response = (await interaction.editReply({
        content: MESSAGES.ja.ROLE_DELETE.SELECT_PROMPT,
        components: [row],
      })) as unknown as AwaitableMessageTarget;

      const selectInteraction = await awaitComponentOrTimeout(
        response,
        interaction,
        this.logger,
        "RoleDeleteHandler",
      );
      if (!selectInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = selectInteraction;

      const selectedCustomRoleId = Number.parseInt(
        selectInteraction.values[0],
        10,
      );
      const result = await this.backendApiClient.deleteCustomRole(
        communityId,
        selectedCustomRoleId,
      );

      const msg = this.resultMessageFormatter.format(
        result,
        MESSAGES.ja.ROLE_DELETE.SUCCESS,
        MESSAGES.ja.ROLE_DELETE.FAILED,
      );

      if (result.ok) {
        await publishComponentSuccess(selectInteraction, interaction, msg);
      } else {
        await replyComponentError(
          selectInteraction,
          interaction,
          this.presenter,
          msg,
        );
      }
    } catch (error) {
      if (isDomainAppError(error)) {
        const msg = this.resultMessageFormatter.formatError(
          error,
          MESSAGES.ja.ROLE_DELETE.FAILED,
        );
        await replyComponentError(
          latestComponent,
          interaction,
          this.presenter,
          msg,
        );
        return;
      }

      this.logger.error({ err: error }, "RoleDelete command failed");
      try {
        await replyComponentError(
          latestComponent,
          interaction,
          this.presenter,
          MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
        );
      } catch (replyErr) {
        this.logger.error(
          { err: replyErr },
          "Failed to send error reply after RoleDelete failure",
        );
      }
    }
  }
}
