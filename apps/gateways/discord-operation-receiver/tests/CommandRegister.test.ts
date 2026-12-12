import "reflect-metadata";
import {
  CommandRegister,
  type ISlashCommandHandler,
} from "@mtg-card-stock/discord-shared/router";
import { type REST, Routes } from "discord.js";
import { describe, expect, it } from "vitest";
import { DI_TYPES } from "../src/DITypes.ts";
import {
  createMockHandler,
  createMockLogger,
  createTestContainer,
} from "./testHelpers.ts";

class TestableCommandRegister extends CommandRegister {
  public lastPutRoute: string | null = null;
  public lastPutBody: unknown = null;
  public putShouldThrow: Error | null = null;

  protected override createRest(_token: string): REST {
    return {
      put: async (route: string, options: { body: unknown }) => {
        if (this.putShouldThrow) throw this.putShouldThrow;
        this.lastPutRoute = route;
        this.lastPutBody = options.body;
        return options.body;
      },
    } as unknown as REST;
  }
}

function createRegister(handlers: ISlashCommandHandler[]) {
  const infoLogs: unknown[] = [];
  const errorLogs: unknown[] = [];
  const logger = createMockLogger();
  (logger as unknown as Record<string, unknown>).info = (
    ...args: unknown[]
  ) => {
    infoLogs.push(args);
  };
  (logger as unknown as Record<string, unknown>).error = (
    ...args: unknown[]
  ) => {
    errorLogs.push(args);
  };

  const container = createTestContainer();
  container.rebind(DI_TYPES.Logger).toConstantValue(logger);
  container.bind(DI_TYPES.DiscordConfig).toConstantValue({
    botToken: "fake-token",
    clientId: "fake-client-id",
  });
  for (const h of handlers) {
    container
      .bind<ISlashCommandHandler>(DI_TYPES.SlashCommandHandler)
      .toConstantValue(h);
  }
  container.bind(DI_TYPES.BackendApiClient).toConstantValue({
    getEnabledFeatures: async () => ["utility"],
  });
  container.bind(DI_TYPES.CommandRegister).to(TestableCommandRegister);

  const register = container.get<TestableCommandRegister>(
    DI_TYPES.CommandRegister,
  );
  return { register, infoLogs, errorLogs };
}

describe("CommandRegister (@multiInject)", () => {
  it("multiInject されたハンドラの commandDefinition を REST に送信する", async () => {
    const { register } = createRegister([
      createMockHandler("cmd-a"),
      createMockHandler("cmd-b"),
    ]);

    await register.register();

    expect(register.lastPutRoute).toBe(
      Routes.applicationCommands("fake-client-id"),
    );
    const body = register.lastPutBody as Array<{ name: string }>;
    expect(body.map((c) => c.name)).toEqual(["cmd-a", "cmd-b"]);
  });

  it("registerForGuild(guildId) で SYSTEM および有効機能のみをギルド登録する", async () => {
    const { register } = createRegister([
      createMockHandler("feature-toggle", async () => {}, "system"),
      createMockHandler("waiwai", async () => {}, "utility"),
      createMockHandler("role-create", async () => {}, "role"),
    ]);

    await register.registerForGuild("guild-123");

    expect(register.lastPutRoute).toBe(
      Routes.applicationGuildCommands("fake-client-id", "guild-123"),
    );
    const body = register.lastPutBody as Array<{ name: string }>;
    expect(body.map((c) => c.name)).toEqual(["feature-toggle", "waiwai"]);
  });

  it("REST エラー時にエラーログを出力し、エラーを伝播する", async () => {
    const { register, errorLogs } = createRegister([
      createMockHandler("test-cmd"),
    ]);
    register.putShouldThrow = new Error("REST API error");

    await expect(register.register()).rejects.toThrow("REST API error");
    expect(errorLogs.length).toBe(1);
  });
});
