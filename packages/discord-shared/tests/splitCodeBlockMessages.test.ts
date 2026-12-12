import "reflect-metadata";
import { describe, expect, it } from "vitest";
import {
  DISCORD_MAX_MESSAGE_LENGTH,
  splitCodeBlockMessages,
} from "../src/presenter/splitCodeBlockMessages.js";

describe("splitCodeBlockMessages", () => {
  it("上限以内のテキストは1つのコードブロックメッセージに収める", () => {
    const body = "4 Lightning Bolt\n4 Counterspell";
    const result = splitCodeBlockMessages(body, {
      header: "**English Decklist**",
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(
      "**English Decklist**\n```\n4 Lightning Bolt\n4 Counterspell\n```",
    );
  });

  it("2,000文字を超える場合は行単位でコードブロックを維持したまま複数チャンクへ分割する", () => {
    const lines = Array.from(
      { length: 90 },
      (_, i) => `1 Very Long Magic Card Name Number ${i + 1} // Backside Name`,
    );
    const body = lines.join("\n");

    const chunks = splitCodeBlockMessages(body, {
      header: "**Decklist**",
    });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]?.startsWith("**Decklist**\n```\n")).toBe(true);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(DISCORD_MAX_MESSAGE_LENGTH);
      expect(chunk.includes("```\n")).toBe(true);
      expect(chunk.endsWith("\n```")).toBe(true);
    }

    // 再結合して元の全行が欠損なく含まれていることを検証
    const restoredLines = chunks.flatMap((chunk, idx) => {
      const withoutHeader =
        idx === 0 ? chunk.replace("**Decklist**\n", "") : chunk;
      const inner = withoutHeader.slice("```\n".length, -"\n```".length);
      return inner.split("\n");
    });
    expect(restoredLines).toEqual(lines);
  });

  it("単一行で上限を超える場合でも安全に分割して上限を守る", () => {
    const hugeLine = "X".repeat(250);
    const chunks = splitCodeBlockMessages(hugeLine, { maxLength: 100 });

    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(100);
    }
  });

  // 囲み文字長以下の maxLength 指定時は即座に RangeError を送出する
  it("見出しとフェンスだけで maxLength 予算を使い切る場合は RangeError を投げる", () => {
    // "**Decklist**\n" (13) + "```\n" (4) + "\n```" (4) = 21 >= maxLength 21
    const split = () =>
      splitCodeBlockMessages("4 Lightning Bolt", {
        header: "**Decklist**",
        maxLength: 21,
      });

    expect(split).toThrow(RangeError);
    expect(split).toThrow(
      "Header and code block fences exceed maxLength budget",
    );
  });
});
