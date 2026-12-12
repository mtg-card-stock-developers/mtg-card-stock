import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import type { ICommandPresenter } from "@mtg-card-stock/discord-shared/presenter";
import type { PermissionDenyReason } from "@mtg-card-stock/discord-shared/utils";
import type {
  CacheType,
  ChatInputCommandInteraction,
  MessageComponentInteraction,
} from "discord.js";
import type { Logger } from "pino";

export interface AwaitableMessageTarget {
  awaitMessageComponent(options: {
    filter: (i: { user: { id: string } }) => boolean;
    time: number;
  }): Promise<MessageComponentInteraction<CacheType>>;
}

export async function replyPermissionDenied(
  presenter: ICommandPresenter,
  interaction: ChatInputCommandInteraction<CacheType>,
  reason?: PermissionDenyReason,
): Promise<void> {
  const content =
    reason === "BACKEND_ERROR"
      ? MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED
      : reason === "FEATURE_DISABLED"
        ? MESSAGES.ja.COMMON.FEATURE_DISABLED
        : MESSAGES.ja.COMMON.PERMISSION_DENIED;
  await presenter.replyError(interaction, { content });
}

/**
 * コンポーネント選択待機のみをタイムアウト try/catch で囲むヘルパー。
 * 後続のバックエンド RPC エラーが TIMEOUT に誤分類されるのを防ぐ。
 */
export async function awaitComponentOrTimeout(
  target: AwaitableMessageTarget,
  interaction: ChatInputCommandInteraction<CacheType>,
  logger: Logger,
  handlerName: string,
  timeMs = 60_000,
): Promise<MessageComponentInteraction<CacheType> | null> {
  try {
    return await target.awaitMessageComponent({
      filter: (i) => i.user.id === interaction.user.id,
      time: timeMs,
    });
  } catch (timeoutErr) {
    logger.warn({ err: timeoutErr }, `Interaction timed out in ${handlerName}`);
    await interaction.editReply({
      content: MESSAGES.ja.COMMON.TIMEOUT,
      components: [],
    });
    return null;
  }
}

export async function publishComponentSuccess(
  componentInteraction: MessageComponentInteraction<CacheType>,
  interaction: ChatInputCommandInteraction<CacheType>,
  channelMessage: string,
): Promise<void> {
  await componentInteraction.update({
    content: MESSAGES.ja.COMMON.PROCESSING_COMPLETED,
    components: [],
  });
  if (interaction.channel && "send" in interaction.channel) {
    await interaction.channel.send({ content: channelMessage });
  }
}

export async function replyComponentError(
  componentInteraction: MessageComponentInteraction<CacheType> | null,
  interaction: ChatInputCommandInteraction<CacheType>,
  presenter: ICommandPresenter,
  content: string,
): Promise<void> {
  if (
    componentInteraction &&
    !componentInteraction.replied &&
    !componentInteraction.deferred
  ) {
    await componentInteraction.update({
      content,
      components: [],
    });
    return;
  }
  await interaction
    .editReply({
      content,
      components: [],
    })
    .catch(async () => {
      await presenter.replyError(interaction, { content });
    });
}
