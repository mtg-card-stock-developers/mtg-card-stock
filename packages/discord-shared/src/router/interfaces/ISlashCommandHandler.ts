import type {
  CacheType,
  ChatInputCommandInteraction,
  ModalSubmitInteraction,
  SlashCommandBuilder,
  SlashCommandOptionsOnlyBuilder,
  SlashCommandSubcommandsOnlyBuilder,
} from "discord.js";

export type AnySlashCommandBuilder =
  | SlashCommandBuilder
  | SlashCommandSubcommandsOnlyBuilder
  | SlashCommandOptionsOnlyBuilder;

export interface ISlashCommandHandler {
  /** このコマンドが属する機能名（BotFeaturesConst.Names.*） */
  readonly featureName: string;
  /** このハンドラが処理するコマンドの定義 */
  readonly commandDefinition: AnySlashCommandBuilder;
  handle(interaction: ChatInputCommandInteraction<CacheType>): Promise<void>;
  /** Modal Submit を扱うコマンドハンドラが任意で実装するプレフィックスまたは判定フック */
  readonly modalCustomIdPrefix?: string;
  matchesModalCustomId?(customId: string): boolean;
  handleModalSubmit?(
    interaction: ModalSubmitInteraction<CacheType>,
  ): Promise<void>;
}
