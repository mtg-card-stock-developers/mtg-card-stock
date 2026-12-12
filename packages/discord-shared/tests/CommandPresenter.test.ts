import "reflect-metadata";
import { MessageFlags } from "discord.js";
import { describe, expect, it } from "vitest";
import { CommandPresenter } from "../src/presenter/index.js";

function createMockInteraction(
  options: { deferred?: boolean; replied?: boolean } = {},
) {
  return {
    deferred: options.deferred ?? false,
    replied: options.replied ?? false,
    lastReply: null as unknown,
    lastEditReply: null as string | null,
    async reply(opts: unknown) {
      this.lastReply = opts;
      this.replied = true;
    },
    async editReply(message: string) {
      this.lastEditReply = message;
    },
  };
}

describe("CommandPresenter", () => {
  const presenter = new CommandPresenter();

  describe("reply", () => {
    it("未応答の interaction に reply() を呼ぶ", async () => {
      const interaction = createMockInteraction();
      await presenter.reply(interaction as never, { content: "Hello!" });
      expect(interaction.lastReply).toBe("Hello!");
      expect(interaction.lastEditReply).toBeNull();
    });

    it("deferred 済みの interaction に editReply() を呼ぶ", async () => {
      const interaction = createMockInteraction({ deferred: true });
      await presenter.reply(interaction as never, { content: "Hello!" });
      expect(interaction.lastReply).toBeNull();
      expect(interaction.lastEditReply).toBe("Hello!");
    });

    it("replied 済みの interaction に editReply() を呼ぶ", async () => {
      const interaction = createMockInteraction({ replied: true });
      await presenter.reply(interaction as never, { content: "Hello!" });
      expect(interaction.lastReply).toBeNull();
      expect(interaction.lastEditReply).toBe("Hello!");
    });
  });

  describe("replyError", () => {
    it("未応答の interaction に Ephemeral フラグ付きで reply() を呼ぶ", async () => {
      const interaction = createMockInteraction();
      await presenter.replyError(interaction as never, { content: "Error!" });
      expect(interaction.lastReply).toEqual({
        content: "Error!",
        flags: MessageFlags.Ephemeral,
      });
      expect(interaction.lastEditReply).toBeNull();
    });

    it("deferred 済みの interaction に editReply() を呼ぶ", async () => {
      const interaction = createMockInteraction({ deferred: true });
      await presenter.replyError(interaction as never, { content: "Error!" });
      expect(interaction.lastReply).toBeNull();
      expect(interaction.lastEditReply).toBe("Error!");
    });

    it("replied 済みの interaction に editReply() を呼ぶ", async () => {
      const interaction = createMockInteraction({ replied: true });
      await presenter.replyError(interaction as never, { content: "Error!" });
      expect(interaction.lastReply).toBeNull();
      expect(interaction.lastEditReply).toBe("Error!");
    });
  });
});
