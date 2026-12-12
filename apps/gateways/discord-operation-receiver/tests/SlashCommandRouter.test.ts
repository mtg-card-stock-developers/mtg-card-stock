import "reflect-metadata";
import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import {
  type ISlashCommandHandler,
  SlashCommandRouter,
} from "@mtg-card-stock/discord-shared/router";
import { describe, expect, it } from "vitest";
import { DI_TYPES } from "../src/DITypes.ts";
import {
  createMockClient,
  createMockHandler,
  createMockInteraction,
  createMockLogger,
  createMockPresenter,
  createTestContainer,
} from "./testHelpers.ts";

function createRouter(handlers: ISlashCommandHandler[]) {
  const presenter = createMockPresenter();
  const errorLogs: unknown[] = [];
  const warnLogs: unknown[] = [];

  const logger = createMockLogger();
  (logger as unknown as Record<string, unknown>).error = (
    ...args: unknown[]
  ) => {
    errorLogs.push(args);
  };
  (logger as unknown as Record<string, unknown>).warn = (
    ...args: unknown[]
  ) => {
    warnLogs.push(args);
  };

  const container = createTestContainer();
  container.rebind(DI_TYPES.Logger).toConstantValue(logger);
  for (const h of handlers) {
    container
      .bind<ISlashCommandHandler>(DI_TYPES.SlashCommandHandler)
      .toConstantValue(h);
  }
  container.bind(DI_TYPES.CommandPresenter).toConstantValue(presenter);
  container.bind(DI_TYPES.SlashCommandRouter).to(SlashCommandRouter);

  const router = container.get<SlashCommandRouter>(DI_TYPES.SlashCommandRouter);
  return { router, presenter, errorLogs, warnLogs };
}

describe("SlashCommandRouter (@multiInject)", () => {
  it("マッチするハンドラの handle() を呼ぶ", async () => {
    let handleCalled = false;
    const handler = createMockHandler("test-cmd", async () => {
      handleCalled = true;
    });
    const { router } = createRouter([handler]);

    const client = createMockClient();
    router.register(client as never);

    const interaction = createMockInteraction({ commandName: "test-cmd" });
    await client.emit("interactionCreate", interaction);

    expect(handleCalled).toBe(true);
  });

  it("未登録コマンド時に MESSAGES.ja.COMMON.UNKNOWN_COMMAND を返す", async () => {
    const { router, presenter } = createRouter([]);

    const client = createMockClient();
    router.register(client as never);

    const interaction = createMockInteraction({ commandName: "unknown-cmd" });
    await client.emit("interactionCreate", interaction);

    expect(presenter.lastError).toEqual({
      content: MESSAGES.ja.COMMON.UNKNOWN_COMMAND,
    });
  });

  it("ハンドラ例外時に MESSAGES.ja.COMMON.INTERNAL_ERROR を返し、replyError 失敗時もクラッシュしない", async () => {
    const handler = createMockHandler("fail-cmd", async () => {
      throw new Error("Handler exploded");
    });
    const { router, presenter, errorLogs } = createRouter([handler]);

    const client = createMockClient();
    router.register(client as never);

    const interaction = createMockInteraction({ commandName: "fail-cmd" });
    await client.emit("interactionCreate", interaction);

    expect(presenter.lastError).toEqual({
      content: MESSAGES.ja.COMMON.INTERNAL_ERROR,
    });

    presenter.replyErrorShouldThrow = new Error("replyError also failed");
    await client.emit("interactionCreate", interaction);
    expect(errorLogs.length).toBeGreaterThan(1);
  });

  it("重複コマンド名がある場合に警告ログを出力し後のハンドラを優先する", async () => {
    let handler1Called = false;
    let handler2Called = false;
    const handler1 = createMockHandler("dup-cmd", async () => {
      handler1Called = true;
    });
    const handler2 = createMockHandler("dup-cmd", async () => {
      handler2Called = true;
    });
    const { router, warnLogs } = createRouter([handler1, handler2]);

    const client = createMockClient();
    router.register(client as never);

    const interaction = createMockInteraction({ commandName: "dup-cmd" });
    await client.emit("interactionCreate", interaction);

    expect(warnLogs.length).toBeGreaterThan(0);
    expect(handler1Called).toBe(false);
    expect(handler2Called).toBe(true);
  });
});
