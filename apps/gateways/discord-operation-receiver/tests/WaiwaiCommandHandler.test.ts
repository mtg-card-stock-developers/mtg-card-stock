import "reflect-metadata";
import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { CacheType, ChatInputCommandInteraction } from "discord.js";
import { describe, expect, it } from "vitest";
import { DI_TYPES } from "../src/DITypes.ts";
import { WaiwaiCommandHandler } from "../src/handler/implement/commands/WaiwaiCommandHandler.ts";
import { DISCORD_COMMANDS } from "../src/infrastructure/config/Loaders.ts";
import {
  createMockBackendApiClient,
  createMockInteraction,
  createMockPresenter,
  createTestContainer,
} from "./testHelpers.ts";

function createHandler(
  backendResult: string | Error,
  backendOverrides: Partial<IBackendApiClient> = {},
) {
  const presenter = createMockPresenter();
  const container = createTestContainer();

  container.bind(DI_TYPES.CommandPresenter).toConstantValue(presenter);
  container.bind(DI_TYPES.BackendApiClient).toConstantValue({
    ...createMockBackendApiClient(backendResult),
    ...backendOverrides,
  });
  container.bind(DI_TYPES.WaiwaiCommandHandler).to(WaiwaiCommandHandler);

  const handler = container.get<WaiwaiCommandHandler>(
    DI_TYPES.WaiwaiCommandHandler,
  );
  return { handler, presenter };
}

describe("WaiwaiCommandHandler", () => {
  it("正しいコマンド名・説明とキャッシュされた commandDefinition を返す", () => {
    const { handler } = createHandler("ok");
    const def1 = handler.commandDefinition;
    const def2 = handler.commandDefinition;
    expect(def1.name).toBe(DISCORD_COMMANDS.WAIWAI.name);
    expect(def1).toBe(def2);
  });

  it("成功時に presenter.reply() を呼ぶ", async () => {
    const { handler, presenter } = createHandler("わいわい！");
    const interaction = createMockInteraction({
      commandName: DISCORD_COMMANDS.WAIWAI.name,
    });

    await handler.handle(
      interaction as unknown as ChatInputCommandInteraction<CacheType>,
    );

    expect(interaction.wasDeferCalled).toBe(true);
    expect(presenter.lastReply).toEqual({ content: "わいわい！" });
    expect(presenter.lastError).toBeNull();
  });

  it("権限確認時のバックエンド障害では PERMISSION_DENIED ではなく BACKEND_COMMUNICATION_FAILED を返す", async () => {
    const { handler, presenter } = createHandler("ok", {
      getEnabledFeatures: async () => {
        throw new Error("UNAVAILABLE");
      },
    });
    const interaction = createMockInteraction({
      commandName: DISCORD_COMMANDS.WAIWAI.name,
    });

    await handler.handle(
      interaction as unknown as ChatInputCommandInteraction<CacheType>,
    );

    expect(presenter.lastError).toEqual({
      content: MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
    });
  });

  it("waiwai RPC 失敗時に BACKEND_COMMUNICATION_FAILED を返し、replyError 失敗時もクラッシュしない", async () => {
    const { handler, presenter } = createHandler(
      new Error("gRPC connection failed"),
    );
    const interaction = createMockInteraction({
      commandName: DISCORD_COMMANDS.WAIWAI.name,
    });

    await handler.handle(
      interaction as unknown as ChatInputCommandInteraction<CacheType>,
    );

    expect(presenter.lastError).toEqual({
      content: MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
    });

    presenter.replyErrorShouldThrow = new Error("replyError also failed");
    await handler.handle(
      interaction as unknown as ChatInputCommandInteraction<CacheType>,
    );
  });

  it("deferReply() 失敗時に COMMAND_START_FAILED でフォールバックする", async () => {
    const { handler, presenter } = createHandler("ok");
    const interaction = createMockInteraction({
      commandName: DISCORD_COMMANDS.WAIWAI.name,
      deferReplyShouldThrow: new Error("deferReply failed"),
    });

    await handler.handle(
      interaction as unknown as ChatInputCommandInteraction<CacheType>,
    );

    expect(presenter.lastError).toEqual({
      content: MESSAGES.ja.COMMON.COMMAND_START_FAILED,
    });
  });
});
