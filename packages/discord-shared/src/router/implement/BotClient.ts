import type { BotCredentials } from "@mtg-card-stock/core/entities/dto";
import { Client } from "discord.js";
import { inject, injectable, multiInject, optional } from "inversify";
import type { Logger } from "pino";
import type {
  DiscordBotClientOptions,
  DiscordConfig,
} from "../../config/index.js";
import { SHARED_DI_TYPES } from "../../DITypes.js";
import type { IBotClient } from "../interfaces/IBotClient.js";
import type { ICommandRegister } from "../interfaces/ICommandRegister.js";
import type { IEventHandler } from "../interfaces/IEventHandler.js";
import type { ISlashCommandRouter } from "../interfaces/ISlashCommandRouter.js";

@injectable()
export class BotClient implements IBotClient {
  public readonly client: Client;

  constructor(
    @inject(SHARED_DI_TYPES.SlashCommandRouter)
    private readonly slashCommandRouter: ISlashCommandRouter,
    @inject(SHARED_DI_TYPES.CommandRegister)
    private readonly commandRegister: ICommandRegister,
    @inject(SHARED_DI_TYPES.Logger)
    private readonly logger: Logger,
    @inject(SHARED_DI_TYPES.BotClientOptions)
    options: DiscordBotClientOptions,
    @multiInject(SHARED_DI_TYPES.EventHandler)
    @optional()
    private readonly eventHandlers: IEventHandler[] = [],
    @inject(SHARED_DI_TYPES.DiscordConfig)
    @optional()
    private readonly discordConfig?: DiscordConfig,
  ) {
    this.client = new Client({
      intents: options.intents,
      ...(options.partials ? { partials: options.partials } : {}),
    });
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
      "BotCredentials must be passed to start() or bound via SHARED_DI_TYPES.DiscordConfig",
    );
  }

  async start(credentials?: BotCredentials): Promise<void> {
    const resolved = this.resolveCredentials(credentials);

    await this.commandRegister.register(resolved);

    this.slashCommandRouter.register(this.client);

    const hasExplicitReadyHandler = this.eventHandlers.some(
      (h) => h.eventName === "ready" || h.eventName === "clientReady",
    );

    for (const handler of this.eventHandlers) {
      if (handler.once) {
        this.client.once(
          handler.eventName,
          (...args) => void handler.execute(...(args as never)),
        );
      } else {
        this.client.on(
          handler.eventName,
          (...args) => void handler.execute(...(args as never)),
        );
      }
    }

    if (!hasExplicitReadyHandler) {
      this.client.once("ready", (readyClient) => {
        this.logger.info({ user: readyClient.user.tag }, "Bot is ready!");
      });
    }

    await this.client.login(resolved.token);
  }

  destroy(): void {
    this.client.destroy();
  }
}
