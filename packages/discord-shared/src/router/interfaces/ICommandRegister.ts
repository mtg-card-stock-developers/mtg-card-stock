import type { BotCredentials } from "@mtg-card-stock/core/entities/dto";

export interface ICommandRegister {
  register(credentials?: BotCredentials): Promise<void>;
  /**
   * 指定ギルドで有効になっているコマンドのみ登録する。
   * feature-service から ON のコマンド名リストを取得し、
   * Routes.applicationGuildCommands で即時反映する。
   */
  registerForGuild(
    guildId: string,
    credentials?: BotCredentials,
  ): Promise<void>;
}
