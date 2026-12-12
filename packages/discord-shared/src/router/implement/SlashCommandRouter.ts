import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import type { Client } from "discord.js";
import { inject, injectable, multiInject, optional } from "inversify";
import type { Logger } from "pino";
import { SHARED_DI_TYPES } from "../../DITypes.js";
import type { ICommandPresenter } from "../../presenter/interfaces/ICommandPresenter.js";
import type { ISlashCommandHandler } from "../interfaces/ISlashCommandHandler.js";
import type { ISlashCommandRouter } from "../interfaces/ISlashCommandRouter.js";

@injectable()
export class SlashCommandRouter implements ISlashCommandRouter {
  @multiInject(SHARED_DI_TYPES.SlashCommandHandler)
  @optional()
  private readonly handlers: ISlashCommandHandler[] = [];

  @inject(SHARED_DI_TYPES.CommandPresenter)
  private readonly presenter!: ICommandPresenter;

  @inject(SHARED_DI_TYPES.Logger)
  private readonly logger!: Logger;

  private handlerMap: Map<string, ISlashCommandHandler> | null = null;

  private getHandlerMap(): Map<string, ISlashCommandHandler> {
    if (!this.handlerMap) {
      const map = new Map<string, ISlashCommandHandler>();
      for (const h of this.handlers ?? []) {
        const name = h.commandDefinition.name;
        if (map.has(name)) {
          this.logger.warn(
            { command: name },
            "Duplicate command name detected, overwriting",
          );
        }
        map.set(name, h);
      }
      this.handlerMap = map;
    }
    return this.handlerMap;
  }

  private findModalHandler(customId: string): ISlashCommandHandler | undefined {
    for (const h of this.handlers ?? []) {
      if (!h.handleModalSubmit) {
        continue;
      }
      if (h.matchesModalCustomId?.(customId)) {
        return h;
      }
      if (h.modalCustomIdPrefix && customId.startsWith(h.modalCustomIdPrefix)) {
        return h;
      }
    }
    return undefined;
  }

  register(client: Client<boolean>): void {
    client.on("interactionCreate", async (interaction) => {
      try {
        if (interaction.isChatInputCommand()) {
          const matched = this.getHandlerMap().get(interaction.commandName);
          if (matched == null) {
            await this.presenter.replyError(interaction, {
              content: MESSAGES.ja.COMMON.UNKNOWN_COMMAND,
            });
            return;
          }
          await matched.handle(interaction);
          return;
        }

        if (interaction.isModalSubmit()) {
          const matched = this.findModalHandler(interaction.customId);
          if (matched?.handleModalSubmit) {
            await matched.handleModalSubmit(interaction);
          }
        }
      } catch (error) {
        this.logger.error({ err: error }, "Interaction execution failed");
        if (interaction.isChatInputCommand() || interaction.isModalSubmit()) {
          try {
            await this.presenter.replyError(interaction, {
              content: MESSAGES.ja.COMMON.INTERNAL_ERROR,
            });
          } catch (replyError) {
            this.logger.error(
              { err: replyError },
              "Failed to send error reply",
            );
          }
        }
      }
    });
  }
}
