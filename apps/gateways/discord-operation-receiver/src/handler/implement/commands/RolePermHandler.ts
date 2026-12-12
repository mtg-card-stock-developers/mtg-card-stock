import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import {
  BotFeaturesConst,
  CommandsConst,
} from "@mtg-card-stock/core/entities/constants";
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
import type { IRolePermHandler } from "../../interfaces/commands/IRolePermHandler.ts";
import {
  type AwaitableMessageTarget,
  awaitComponentOrTimeout,
  publishComponentSuccess,
  replyComponentError,
  replyPermissionDenied,
} from "./interactionHelpers.ts";

@injectable()
export class RolePermHandler implements IRolePermHandler {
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
    .setName(DISCORD_COMMANDS.ROLE_PERM.name)
    .setDescription(DISCORD_COMMANDS.ROLE_PERM.description);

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
        "deferReply failed in RolePermHandler",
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
      CommandType.RolePerm.getValue(),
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
          content: MESSAGES.ja.ROLE_PERM.CUSTOM_ROLE_NOT_FOUND,
        });
        return;
      }

      const customRoleSelect = new StringSelectMenuBuilder()
        .setCustomId("customRoleSelect")
        .setPlaceholder(MESSAGES.ja.ROLE_PERM.SELECT_CUSTOM_ROLE_PLACEHOLDER)
        .addOptions(
          customRoles.map((role) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(role.name)
              .setValue(String(role.id)),
          ),
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        customRoleSelect,
      );

      const response = (await interaction.editReply({
        content: MESSAGES.ja.ROLE_PERM.SELECT_CUSTOM_ROLE_PROMPT,
        components: [row],
      })) as unknown as AwaitableMessageTarget;

      const selectInteraction = await awaitComponentOrTimeout(
        response,
        interaction,
        this.logger,
        "RolePermHandler",
      );
      if (!selectInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = selectInteraction;

      const selectedCustomRoleId = Number.parseInt(
        selectInteraction.values[0],
        10,
      );
      const selectedCustomRole =
        await this.backendApiClient.getCustomRoleById(selectedCustomRoleId);

      if (!selectedCustomRole) {
        await selectInteraction.update({
          content: MESSAGES.ja.ROLE_PERM.CUSTOM_ROLE_NOT_FOUND,
          components: [],
        });
        return;
      }

      const existingPermissions =
        await this.backendApiClient.getCommandPermissionsByCustomRoleId(
          communityId,
          selectedCustomRoleId,
        );
      const permissionMap = new Map<string, boolean>();
      if (existingPermissions) {
        for (const p of existingPermissions) {
          permissionMap.set(
            `${p.command_category_type}-${p.command_type}`,
            p.is_allow,
          );
        }
      }

      const categories = Array.from(
        new Set(CommandsConst.Commands.map((cmd) => cmd.commandCategoryType)),
      ).sort((a, b) => a - b);

      const categorySelect = new StringSelectMenuBuilder()
        .setCustomId("categorySelect")
        .setPlaceholder(MESSAGES.ja.ROLE_PERM.SELECT_CATEGORY_PLACEHOLDER)
        .addOptions(
          categories.map((categoryType) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(
                CommandsConst.CategoryNames[
                  categoryType as keyof typeof CommandsConst.CategoryNames
                ] || `カテゴリ${categoryType}`,
              )
              .setValue(categoryType.toString()),
          ),
        );

      const categoryRow =
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          categorySelect,
        );

      await selectInteraction.update({
        content: MESSAGES.ja.ROLE_PERM.SELECT_CATEGORY_PROMPT(
          selectedCustomRole.name,
        ),
        components: [categoryRow],
      });
      latestComponent = null;

      const categoryInteraction = await awaitComponentOrTimeout(
        selectInteraction.message as unknown as AwaitableMessageTarget,
        interaction,
        this.logger,
        "RolePermHandler",
      );
      if (!categoryInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = categoryInteraction;

      const selectedCategoryType = Number.parseInt(
        categoryInteraction.values[0],
        10,
      );
      const categoryCommands = CommandsConst.Commands.filter(
        (cmd) => cmd.commandCategoryType === selectedCategoryType,
      );

      const commandSelect = new StringSelectMenuBuilder()
        .setCustomId("commandSelect")
        .setPlaceholder(MESSAGES.ja.ROLE_PERM.SELECT_COMMAND_PLACEHOLDER)
        .addOptions(
          categoryCommands.map((cmd) => {
            const key = `${cmd.commandCategoryType}-${cmd.commandType}`;
            const isAllowed = permissionMap.get(key);
            const status =
              isAllowed === true ? " ✅" : isAllowed === false ? " ❌" : " ⚪";
            return new StringSelectMenuOptionBuilder()
              .setLabel(`${cmd.name}${status}`)
              .setValue(`${cmd.commandCategoryType}-${cmd.commandType}`)
              .setDescription(
                isAllowed === true
                  ? MESSAGES.ja.ROLE_PERM.ALLOW
                  : isAllowed === false
                    ? MESSAGES.ja.ROLE_PERM.DENY
                    : MESSAGES.ja.ROLE_PERM.UNSET,
              );
          }),
        );

      const commandRow =
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          commandSelect,
        );

      await categoryInteraction.update({
        content: MESSAGES.ja.ROLE_PERM.SELECT_COMMAND_PROMPT(
          CommandsConst.CategoryNames[
            selectedCategoryType as keyof typeof CommandsConst.CategoryNames
          ],
        ),
        components: [commandRow],
      });
      latestComponent = null;

      const commandInteraction = await awaitComponentOrTimeout(
        categoryInteraction.message as unknown as AwaitableMessageTarget,
        interaction,
        this.logger,
        "RolePermHandler",
      );
      if (!commandInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = commandInteraction;

      const [categoryTypeStr, commandTypeStr] =
        commandInteraction.values[0].split("-");
      const selectedCommand = CommandsConst.Commands.find(
        (cmd) =>
          cmd.commandCategoryType === Number.parseInt(categoryTypeStr, 10) &&
          cmd.commandType === Number.parseInt(commandTypeStr, 10),
      );

      if (!selectedCommand) {
        await commandInteraction.update({
          content: MESSAGES.ja.ROLE_PERM.COMMAND_NOT_FOUND,
          components: [],
        });
        return;
      }

      const allowButton = new ButtonBuilder()
        .setCustomId("allow")
        .setLabel(MESSAGES.ja.ROLE_PERM.ALLOW)
        .setStyle(ButtonStyle.Success);

      const denyButton = new ButtonBuilder()
        .setCustomId("deny")
        .setLabel(MESSAGES.ja.ROLE_PERM.DENY)
        .setStyle(ButtonStyle.Danger);

      const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        allowButton,
        denyButton,
      );

      await commandInteraction.update({
        content: MESSAGES.ja.ROLE_PERM.SELECT_PERMISSION_PROMPT(
          selectedCommand.name,
        ),
        components: [buttonRow],
      });
      latestComponent = null;

      const buttonInteraction = await awaitComponentOrTimeout(
        commandInteraction.message as unknown as AwaitableMessageTarget,
        interaction,
        this.logger,
        "RolePermHandler",
      );
      if (!buttonInteraction?.isButton()) {
        return;
      }
      latestComponent = buttonInteraction;

      const isAllow = buttonInteraction.customId === "allow";
      const result = await this.backendApiClient.updateCommandPermission(
        communityId,
        selectedCustomRoleId,
        selectedCommand.commandCategoryType,
        selectedCommand.commandType,
        isAllow,
      );

      const msg = this.resultMessageFormatter.format(
        result,
        MESSAGES.ja.ROLE_PERM.SUCCESS,
        MESSAGES.ja.ROLE_PERM.FAILED,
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
          MESSAGES.ja.ROLE_PERM.FAILED,
        );
        await replyComponentError(
          latestComponent,
          interaction,
          this.presenter,
          msg,
        );
        return;
      }

      this.logger.error({ err: error }, "RolePerm command failed");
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
          "Failed to send error reply after RolePerm failure",
        );
      }
    }
  }
}
