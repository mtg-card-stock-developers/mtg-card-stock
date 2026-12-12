import { BotFeaturesConst } from "@mtg-card-stock/core/entities/constants";
import type { BotCredentials } from "@mtg-card-stock/core/entities/dto";
import { REST, Routes } from "discord.js";
import { inject, injectable, multiInject, optional } from "inversify";
import type { Logger } from "pino";
import type { DiscordConfig } from "../../config/index.js";
import { SHARED_DI_TYPES } from "../../DITypes.js";
import type { IBackendApiClient } from "../../infrastructure/interfaces/IBackendApiClient.js";
import type { ICommandRegister } from "../interfaces/ICommandRegister.js";
import type { ISlashCommandHandler } from "../interfaces/ISlashCommandHandler.js";

@injectable()
export class CommandRegister implements ICommandRegister {
  @multiInject(SHARED_DI_TYPES.SlashCommandHandler)
  @optional()
  private readonly handlers: ISlashCommandHandler[] = [];

  @inject(SHARED_DI_TYPES.BackendApiClient)
  private readonly backendApiClient!: IBackendApiClient;

  @inject(SHARED_DI_TYPES.Logger)
  private readonly logger!: Logger;

  @inject(SHARED_DI_TYPES.DiscordConfig)
  @optional()
  private readonly discordConfig?: DiscordConfig;

  protected createRest(token: string): REST {
    return new REST({ version: "10" }).setToken(token);
  }

  private resolveCredentials(credentials?: BotCredentials): BotCredentials {
    if (credentials) {
      return credentials;
    }
    if (this.discordConfig) {
      return {
        token: this.discordConfig.botToken,
        clientId: this.discordConfig.clientId,
      };
    }
    throw new Error(
      "BotCredentials must be passed or bound via SHARED_DI_TYPES.DiscordConfig",
    );
  }

  async register(credentials?: BotCredentials): Promise<void> {
    const resolved = this.resolveCredentials(credentials);
    const commands = this.handlers.map((h) => h.commandDefinition.toJSON());
    this.logger.info(
      { commands: commands.map((c) => c.name) },
      "Registering global slash commands",
    );
    const rest = this.createRest(resolved.token);
    try {
      await rest.put(Routes.applicationCommands(resolved.clientId), {
        body: commands,
      });
    } catch (error) {
      this.logger.error(
        { err: error, commands: commands.map((c) => c.name) },
        "Failed to register global slash commands",
      );
      throw error;
    }
  }

  async registerForGuild(
    guildId: string,
    credentials?: BotCredentials,
  ): Promise<void> {
    const resolved = this.resolveCredentials(credentials);

    let enabledFeatureNames: string[];
    try {
      enabledFeatureNames =
        await this.backendApiClient.getEnabledFeatures(guildId);
    } catch (error) {
      this.logger.error(
        { err: error, guildId },
        "Failed to get enabled features from backend-api; skipping guild registration",
      );
      return;
    }

    const enabledSet = new Set(enabledFeatureNames);
    const enabledCommands = this.handlers
      .filter(
        (h) =>
          h.featureName === BotFeaturesConst.Names.SYSTEM ||
          enabledSet.has(h.featureName),
      )
      .map((h) => h.commandDefinition.toJSON());

    this.logger.info(
      { guildId, commands: enabledCommands.map((c) => c.name) },
      "Registering guild slash commands",
    );

    const rest = this.createRest(resolved.token);
    try {
      await rest.put(
        Routes.applicationGuildCommands(resolved.clientId, guildId),
        { body: enabledCommands },
      );
    } catch (error) {
      this.logger.error(
        { err: error, guildId, commands: enabledCommands.map((c) => c.name) },
        "Failed to register guild slash commands",
      );
      throw error;
    }
  }
}
