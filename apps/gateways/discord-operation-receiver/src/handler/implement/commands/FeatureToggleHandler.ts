import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import { BotFeaturesConst } from "@mtg-card-stock/core/entities/constants";
import {
  CommandCategoryType,
  CommandType,
} from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { ICommandPresenter } from "@mtg-card-stock/discord-shared/presenter";
import type { ICommandRegister } from "@mtg-card-stock/discord-shared/router";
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
import type { IFeatureToggleHandler } from "../../interfaces/commands/IFeatureToggleHandler.ts";
import {
  type AwaitableMessageTarget,
  awaitComponentOrTimeout,
  publishComponentSuccess,
  replyComponentError,
  replyPermissionDenied,
} from "./interactionHelpers.ts";

@injectable()
export class FeatureToggleHandler implements IFeatureToggleHandler {
  readonly featureName = BotFeaturesConst.Names.SYSTEM;

  @inject(DI_TYPES.CommandPresenter)
  private readonly presenter!: ICommandPresenter;

  @inject(DI_TYPES.BackendApiClient)
  private readonly backendApiClient!: IBackendApiClient;

  @inject(DI_TYPES.CommandPermissionGuard)
  private readonly permissionGuard!: ICommandPermissionGuard;

  @inject(DI_TYPES.ResultMessageFormatter)
  private readonly resultMessageFormatter!: IResultMessageFormatter;

  @inject(DI_TYPES.CommandRegisterFactory)
  private readonly getCommandRegister!: () => ICommandRegister;

  @inject(DI_TYPES.Logger)
  private readonly logger!: Logger;

  private readonly _commandDefinition = new SlashCommandBuilder()
    .setName(DISCORD_COMMANDS.FEATURE_TOGGLE.name)
    .setDescription(DISCORD_COMMANDS.FEATURE_TOGGLE.description);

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
        "deferReply failed in FeatureToggleHandler",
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
      CommandCategoryType.System.getValue(),
      CommandType.FeatureToggle.getValue(),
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
    let selectedFeatureNameForError: string | null = null;

    try {
      const allFeatures = await this.backendApiClient.getAllBotFeatures();
      if (!allFeatures || allFeatures.length === 0) {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.FEATURE_TOGGLE.NOT_FOUND,
        });
        return;
      }

      const enabledFeatures = await this.backendApiClient.getEnabledFeatures(
        interaction.guildId,
      );
      const enabledSet = new Set(enabledFeatures);

      const featureSelect = new StringSelectMenuBuilder()
        .setCustomId("featureSelect")
        .setPlaceholder(MESSAGES.ja.FEATURE_TOGGLE.SELECT_PLACEHOLDER)
        .addOptions(
          allFeatures.map((f) => {
            const isEnabled = enabledSet.has(f.name);
            const status = isEnabled ? " ✅ (ON)" : " ❌ (OFF)";
            return new StringSelectMenuOptionBuilder()
              .setLabel(f.name)
              .setValue(f.name)
              .setDescription(`${f.description}${status}`);
          }),
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        featureSelect,
      );

      const response = (await interaction.editReply({
        content: MESSAGES.ja.FEATURE_TOGGLE.SELECT_PROMPT,
        components: [row],
      })) as unknown as AwaitableMessageTarget;

      const selectInteraction = await awaitComponentOrTimeout(
        response,
        interaction,
        this.logger,
        "FeatureToggleHandler",
      );
      if (!selectInteraction?.isStringSelectMenu()) {
        return;
      }
      latestComponent = selectInteraction;

      const selectedFeatureName = selectInteraction.values[0];
      const selectedFeature = allFeatures.find(
        (f) => f.name === selectedFeatureName,
      );

      if (!selectedFeature) {
        await selectInteraction.update({
          content: MESSAGES.ja.FEATURE_TOGGLE.FEATURE_NOT_FOUND,
          components: [],
        });
        return;
      }
      selectedFeatureNameForError = selectedFeature.name;

      const enableButton = new ButtonBuilder()
        .setCustomId("enable")
        .setLabel(MESSAGES.ja.FEATURE_TOGGLE.ENABLE)
        .setStyle(ButtonStyle.Success);

      const disableButton = new ButtonBuilder()
        .setCustomId("disable")
        .setLabel(MESSAGES.ja.FEATURE_TOGGLE.DISABLE)
        .setStyle(ButtonStyle.Danger);

      const buttonRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        enableButton,
        disableButton,
      );

      await selectInteraction.update({
        content: MESSAGES.ja.FEATURE_TOGGLE.SELECT_ACTION_PROMPT(
          selectedFeature.name,
        ),
        components: [buttonRow],
      });
      latestComponent = null;

      const buttonInteraction = await awaitComponentOrTimeout(
        selectInteraction.message as unknown as AwaitableMessageTarget,
        interaction,
        this.logger,
        "FeatureToggleHandler",
      );
      if (!buttonInteraction?.isButton()) {
        return;
      }
      latestComponent = buttonInteraction;

      const isEnabled = buttonInteraction.customId === "enable";
      const result = await this.backendApiClient.setFeatureToggle(
        communityId,
        selectedFeature.name,
        isEnabled,
      );

      if (result) {
        try {
          await this.getCommandRegister().registerForGuild(interaction.guildId);
        } catch (regErr) {
          this.logger.error(
            { err: regErr, guildId: interaction.guildId },
            "Failed to re-register guild commands after feature toggle",
          );
        }

        const msg = MESSAGES.ja.FEATURE_TOGGLE.SUCCESS(
          selectedFeature.name,
          isEnabled,
        );
        await publishComponentSuccess(buttonInteraction, interaction, msg);
      } else {
        const msg = MESSAGES.ja.FEATURE_TOGGLE.FAILED(selectedFeature.name);
        await replyComponentError(
          buttonInteraction,
          interaction,
          this.presenter,
          msg,
        );
      }
    } catch (error) {
      if (isDomainAppError(error)) {
        const prefix = selectedFeatureNameForError
          ? MESSAGES.ja.FEATURE_TOGGLE.FAILED(selectedFeatureNameForError)
          : MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED;
        const msg = this.resultMessageFormatter.formatError(error, prefix);
        await replyComponentError(
          latestComponent,
          interaction,
          this.presenter,
          msg,
        );
        return;
      }

      this.logger.error({ err: error }, "FeatureToggle command failed");
      try {
        await replyComponentError(
          latestComponent,
          interaction,
          this.presenter,
          MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
        );
      } catch (replyErr) {
        this.logger.error({ err: replyErr }, "Failed to send error reply");
      }
    }
  }
}
