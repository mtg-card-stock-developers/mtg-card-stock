import type { CommandReplyDto } from "@mtg-card-stock/core/entities/dto";
import { MessageFlags } from "discord.js";
import { injectable } from "inversify";
import type {
  CommandOrModalInteraction,
  ICommandPresenter,
} from "../interfaces/ICommandPresenter.js";

@injectable()
export class CommandPresenter implements ICommandPresenter {
  async reply(
    interaction: CommandOrModalInteraction,
    data: CommandReplyDto,
  ): Promise<void> {
    if (interaction.replied || interaction.deferred) {
      await interaction.editReply(data.content);
    } else {
      await interaction.reply(data.content);
    }
  }

  async replyError(
    interaction: CommandOrModalInteraction,
    data: CommandReplyDto,
  ): Promise<void> {
    if (interaction.replied || interaction.deferred) {
      await interaction.editReply(data.content);
    } else {
      await interaction.reply({
        content: data.content,
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
