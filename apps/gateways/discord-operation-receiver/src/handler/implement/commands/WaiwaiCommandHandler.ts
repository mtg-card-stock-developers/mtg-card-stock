import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import { BotFeaturesConst } from "@mtg-card-stock/core/entities/constants";
import {
  CommandCategoryType,
  CommandType,
} from "@mtg-card-stock/core/entities/vo";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { ICommandPresenter } from "@mtg-card-stock/discord-shared/presenter";
import type { ICommandPermissionGuard } from "@mtg-card-stock/discord-shared/utils";
import type { CacheType, ChatInputCommandInteraction } from "discord.js";
import { SlashCommandBuilder } from "discord.js";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../../../DITypes.ts";
import { DISCORD_COMMANDS } from "../../../infrastructure/config/Loaders.ts";
import type { IWaiwaiCommandHandler } from "../../interfaces/commands/IWaiwaiCommandHandler.ts";
import { replyPermissionDenied } from "./interactionHelpers.ts";

@injectable()
export class WaiwaiCommandHandler implements IWaiwaiCommandHandler {
  readonly featureName = BotFeaturesConst.Names.UTILITY;

  @inject(DI_TYPES.CommandPresenter)
  private readonly presenter!: ICommandPresenter;

  @inject(DI_TYPES.BackendApiClient)
  private readonly backendApiClient!: IBackendApiClient;

  @inject(DI_TYPES.CommandPermissionGuard)
  private readonly permissionGuard!: ICommandPermissionGuard;

  @inject(DI_TYPES.Logger)
  private readonly logger!: Logger;

  private readonly _commandDefinition = new SlashCommandBuilder()
    .setName(DISCORD_COMMANDS.WAIWAI.name)
    .setDescription(DISCORD_COMMANDS.WAIWAI.description);

  get commandDefinition(): SlashCommandBuilder {
    return this._commandDefinition;
  }

  async handle(
    interaction: ChatInputCommandInteraction<CacheType>,
  ): Promise<void> {
    try {
      await interaction.deferReply();
    } catch (deferError) {
      this.logger.error({ err: deferError }, "deferReply failed");
      try {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.COMMON.COMMAND_START_FAILED,
        });
      } catch (replyErr) {
        this.logger.error({ err: replyErr }, "Fallback reply also failed");
      }
      return;
    }

    const checkResult = await this.permissionGuard.check(
      interaction,
      CommandCategoryType.Basic.getValue(),
      CommandType.Waiwai.getValue(),
    );

    if (!checkResult.hasPermission) {
      await replyPermissionDenied(
        this.presenter,
        interaction,
        checkResult.reason,
      );
      return;
    }

    try {
      const result = await this.backendApiClient.waiwai();
      await this.presenter.reply(interaction, { content: result.message });
    } catch (error) {
      this.logger.error({ err: error }, "waiwai command failed");
      try {
        await this.presenter.replyError(interaction, {
          content: MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
        });
      } catch (replyErr) {
        this.logger.error(
          { err: replyErr },
          "Failed to send error reply after waiwai failure",
        );
      }
    }
  }
}
