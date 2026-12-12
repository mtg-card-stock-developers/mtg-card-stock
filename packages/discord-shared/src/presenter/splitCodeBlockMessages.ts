export const DISCORD_MAX_MESSAGE_LENGTH = 2000;

export interface SplitCodeBlockOptions {
  /** 先頭チャンクのコードブロック直前に付与する見出しテキスト（例: "**🇺🇸 English Decklist**"） */
  readonly header?: string;
  /** コードブロックの言語指定（例: "text"） */
  readonly language?: string;
  /** 1メッセージあたりの最大文字数（デフォルト: 2000） */
  readonly maxLength?: number;
}

/**
 * Discord の文字数上限（デフォルト 2,000 文字）を超えないよう、
 * コードブロック形式（``` ... ```）を維持したまま行単位で複数メッセージへ分割する。
 */
export function splitCodeBlockMessages(
  body: string,
  options: SplitCodeBlockOptions = {},
): string[] {
  const maxLength = options.maxLength ?? DISCORD_MAX_MESSAGE_LENGTH;
  const language = options.language ?? "";
  const fenceOpen = `\`\`\`${language}\n`;
  const fenceClose = "\n```";
  const fenceOverhead = fenceOpen.length + fenceClose.length;

  const firstPrefix = options.header ? `${options.header}\n` : "";
  if (firstPrefix.length + fenceOverhead >= maxLength) {
    throw new RangeError(
      "Header and code block fences exceed maxLength budget",
    );
  }

  const normalized = body.replace(/\r\n/g, "\n");
  const rawLines = normalized.length === 0 ? [""] : normalized.split("\n");

  const chunks: string[] = [];
  let currentLines: string[] = [];
  let currentLength = 0;

  const getAvailableContentBudget = (isFirstChunk: boolean): number => {
    const prefixLen = isFirstChunk ? firstPrefix.length : 0;
    return maxLength - prefixLen - fenceOverhead;
  };

  const flushChunk = (): void => {
    const isFirstChunk = chunks.length === 0;
    const prefix = isFirstChunk ? firstPrefix : "";
    chunks.push(`${prefix}${fenceOpen}${currentLines.join("\n")}${fenceClose}`);
    currentLines = [];
    currentLength = 0;
  };

  for (const line of rawLines) {
    let remaining = line;

    while (true) {
      const isFirstChunk = chunks.length === 0;
      const budget = getAvailableContentBudget(isFirstChunk);
      const separatorLen = currentLines.length > 0 ? 1 : 0;

      if (currentLength + separatorLen + remaining.length <= budget) {
        currentLines.push(remaining);
        currentLength += separatorLen + remaining.length;
        break;
      }

      if (currentLines.length > 0) {
        flushChunk();
        continue;
      }

      // 1行だけで budget を超える異常長行は安全に切り詰めて分割する
      const sliceBudget = getAvailableContentBudget(chunks.length === 0);
      currentLines.push(remaining.slice(0, sliceBudget));
      currentLength = sliceBudget;
      flushChunk();
      remaining = remaining.slice(sliceBudget);
      if (remaining.length === 0) {
        break;
      }
    }
  }

  if (currentLines.length > 0 || chunks.length === 0) {
    flushChunk();
  }

  return chunks;
}
