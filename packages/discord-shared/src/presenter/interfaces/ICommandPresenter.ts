import type { CommandReplyDto } from "@mtg-card-stock/core/entities/dto";
import type {
  CacheType,
  ChatInputCommandInteraction,
  ModalSubmitInteraction,
} from "discord.js";

export type CommandOrModalInteraction<Cached extends CacheType = CacheType> =
  | ChatInputCommandInteraction<Cached>
  | ModalSubmitInteraction<Cached>;

export interface ICommandPresenter {
  reply(
    interaction: CommandOrModalInteraction,
    data: CommandReplyDto,
  ): Promise<void>;
  replyError(
    interaction: CommandOrModalInteraction,
    data: CommandReplyDto,
  ): Promise<void>;
}
