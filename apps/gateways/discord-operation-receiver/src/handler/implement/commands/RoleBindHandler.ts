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
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import { DISCORD_COMMANDS } from "../../../infrastructure/config/Loaders.ts";
import type { IRoleBindHandler } from "../../interfaces/commands/IRoleBindHandler.ts";
import {
  type AwaitableMessageTarget,
  awaitComponentOrTimeout,
  publishComponentSuccess,
  replyComponentError,
  replyPermissionDenied,
} from "./interactionHelpers.ts";

@injectable()
export class RoleBindHandler implements IRoleBindHandler {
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
    .setName(DISCORD_COMMANDS.ROLE_BIND.name)
    .setDescription(DISCORD_COMMANDS.ROLE_BIND.description);

  get commandDefinition(): SlashCommandBuilder {
    return this._commandDefinition as SlashCommandBuilder;
  }

  async handle(
    interaction: ChatInputCommandInteraction<CacheType>,
  ): Promise<void> {
    if (!interaction.guildId || !interaction.guild) {
      await this.presenter.replyError(interaction, {
        content: MESSAGES.ja.COMMON.GUILD_REQUIRED,
      });
      return;
    }

    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } catch (deferError) {
      this.logger.error(
        { err: deferError },
        "deferReply failed in RoleBindHandler",
      );
      await this.presenter
        .replyError(interaction, {
          content: MESSAGES.ja.COMMON.COMMAND_START_FAILED,
        })
        .catch(() => {});
      return;
    }

    const checkResult = await this.permissionGuard.check(
      interaction,
      CommandCategoryType.Role.getValue(),
      CommandType.RoleBind.getValue(),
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
      const guildRoles = Array.from(interaction.guild.roles.cache.values());
      if (guildRoles.length === 0) {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.ROLE_BIND.DISCORD_ROLE_NOT_FOUND,
        });
        return;
      }

      const roleSelect = new StringSelectMenuBuilder()
        .setCustomId("roleSelect")
        .setPlaceholder(MESSAGES.ja.ROLE_BIND.SELECT_DISCORD_ROLE_PLACEHOLDER)
        .addOptions(
          guildRoles
            .slice(0, 25)
            .map((role) =>
              new StringSelectMenuOptionBuilder()
                .setLabel(role.name)
                .setValue(role.id),
            ),
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        roleSelect,
      );

      const response = (await interaction.editReply({
        content: MESSAGES.ja.ROLE_BIND.SELECT_DISCORD_ROLE_PROMPT,
        components: [row],
      })) as unknown as AwaitableMessageTarget;

      const selectInteraction = await awaitComponentOrTimeout(
        response,
        interaction,
        this.logger,
        "RoleBindHandler",
      );
      if (!selectInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = selectInteraction;

      const roleClientId = selectInteraction.values[0];
      const roleId =
        await this.backendApiClient.getRoleIdByCommunityIdAndClientId(
          communityId,
          BigInt(roleClientId),
        );

      if (roleId == null) {
        await selectInteraction.update({
          content: MESSAGES.ja.ROLE_BIND.ROLE_NOT_REGISTERED,
          components: [],
        });
        return;
      }

      const selectedRoleName =
        guildRoles.find((r) => r.id === roleClientId)?.name ||
        MESSAGES.ja.COMMON.UNKNOWN_ROLE;
      const customRoles =
        await this.backendApiClient.getAllCustomRoles(communityId);

      if (!customRoles || customRoles.length === 0) {
        await selectInteraction.update({
          content: MESSAGES.ja.ROLE_BIND.CUSTOM_ROLE_NOT_FOUND,
          components: [],
        });
        return;
      }

      const currentBinding =
        await this.backendApiClient.getRoleCustomRoleByRoleId(
          communityId,
          roleId,
        );
      const customRoleOptions = customRoles.map((customRole) => {
        const isBound =
          Boolean(currentBinding) &&
          String(currentBinding?.custom_role_id) === String(customRole.id);
        const bindingStatus = isBound ? "✅" : "❌";

        return {
          label: `${bindingStatus} ${customRole.name}`,
          value: customRole.id.toString(),
          description: isBound
            ? MESSAGES.ja.ROLE_BIND.BOUND
            : MESSAGES.ja.ROLE_BIND.UNBOUND,
        };
      });

      const customRoleSelect = new StringSelectMenuBuilder()
        .setCustomId("customRoleSelect")
        .setPlaceholder(MESSAGES.ja.ROLE_BIND.SELECT_CUSTOM_ROLE_PLACEHOLDER)
        .addOptions(
          customRoleOptions.map((opt) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(opt.label)
              .setValue(opt.value)
              .setDescription(opt.description),
          ),
        );

      const customRoleRow =
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          customRoleSelect,
        );

      await selectInteraction.update({
        content:
          MESSAGES.ja.ROLE_BIND.SELECT_CUSTOM_ROLE_PROMPT(selectedRoleName),
        components: [customRoleRow],
      });
      latestComponent = null;

      const customRoleInteraction = await awaitComponentOrTimeout(
        selectInteraction.message as unknown as AwaitableMessageTarget,
        interaction,
        this.logger,
        "RoleBindHandler",
      );
      if (!customRoleInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = customRoleInteraction;

      const selectedCustomRoleId = Number.parseInt(
        customRoleInteraction.values[0],
        10,
      );
      const selectedCustomRole =
        await this.backendApiClient.getCustomRoleById(selectedCustomRoleId);

      if (!selectedCustomRole) {
        await customRoleInteraction.update({
          content: MESSAGES.ja.ROLE_BIND.CUSTOM_ROLE_NOT_FOUND,
          components: [],
        });
        return;
      }

      const isBoundToThisCustomRole =
        currentBinding &&
        Number(currentBinding.custom_role_id) === selectedCustomRoleId;
      const buttons: ButtonBuilder[] = [];

      if (isBoundToThisCustomRole) {
        buttons.push(
          new ButtonBuilder()
            .setCustomId("release")
            .setLabel(MESSAGES.ja.ROLE_SYSBIND.UNBIND)
            .setStyle(ButtonStyle.Danger),
        );
      } else if (currentBinding) {
        const otherCustomRole = await this.backendApiClient.getCustomRoleById(
          Number(currentBinding.custom_role_id),
        );
        const otherCustomRoleName = otherCustomRole
          ? otherCustomRole.name
          : MESSAGES.ja.ROLE_BIND.UNKNOWN_ROLE;
        await customRoleInteraction.update({
          content: MESSAGES.ja.ROLE_BIND.ALREADY_BOUND(otherCustomRoleName),
          components: [],
        });
        return;
      } else {
        buttons.push(
          new ButtonBuilder()
            .setCustomId("bind")
            .setLabel(MESSAGES.ja.ROLE_SYSBIND.BIND)
            .setStyle(ButtonStyle.Success),
        );
      }

      const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        ...buttons,
      );

      await customRoleInteraction.update({
        content: MESSAGES.ja.ROLE_BIND.SELECT_ACTION_PROMPT(
          selectedRoleName,
          selectedCustomRole.name,
        ),
        components: [buttonRow],
      });
      latestComponent = null;

      const buttonInteraction = await awaitComponentOrTimeout(
        customRoleInteraction.message as unknown as AwaitableMessageTarget,
        interaction,
        this.logger,
        "RoleBindHandler",
      );
      if (!buttonInteraction?.isButton()) {
        return;
      }
      latestComponent = buttonInteraction;

      const result =
        buttonInteraction.customId === "bind"
          ? await this.backendApiClient.bindRoleToCustomRole(
              communityId,
              roleId,
              selectedCustomRoleId,
            )
          : await this.backendApiClient.releaseRoleFromCustomRole(
              communityId,
              roleId,
            );

      const msg = this.resultMessageFormatter.format(
        result,
        MESSAGES.ja.ROLE_ACTION.SUCCESS,
        MESSAGES.ja.ROLE_ACTION.FAILED,
      );

      if (result.ok) {
        await publishComponentSuccess(buttonInteraction, interaction, msg);
      } else {
        await replyComponentError(
          buttonInteraction,
          interaction,
          this.presenter,
          msg,
        );
      }
    } catch (error) {
      if (isDomainAppError(error)) {
        const msg = this.resultMessageFormatter.formatError(
          error,
          MESSAGES.ja.ROLE_ACTION.FAILED,
        );
        await replyComponentError(
          latestComponent,
          interaction,
          this.presenter,
          msg,
        );
        return;
      }

      this.logger.error({ err: error }, "RoleBind command failed");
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
          "Failed to send error reply after RoleBind failure",
        );
      }
    }
  }
}
