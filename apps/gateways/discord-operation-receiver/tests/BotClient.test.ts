import "reflect-metadata";
import type { BotCredentials } from "@mtg-card-stock/core/entities/dto";
import {
  BotClient,
  type IBotClient,
  type ICommandRegister,
  type IEventHandler,
  type ISlashCommandHandler,
  type ISlashCommandRouter,
} from "@mtg-card-stock/discord-shared/router";
import { GatewayIntentBits, Partials } from "discord.js";
import { describe, expect, it } from "vitest";
import { DI_TYPES } from "../src/DITypes.ts";
import { createContainer } from "../src/di.config.ts";
import { createMockLogger } from "./testHelpers.ts";

function createCallTracker() {
  const calls: string[] = [];

  const mockRouter: ISlashCommandRouter = {
    register(_client) {
      calls.push("slashCommandRouter.register");
    },
  };

  const mockRegister: ICommandRegister = {
    async register(_credentials) {
      calls.push("commandRegister.register");
    },
    async registerForGuild(_guildId, _credentials) {
      calls.push("commandRegister.registerForGuild");
    },
  };

  const mockClient = {
    destroyCalled: false,
    once(event: string, _cb: (...args: unknown[]) => void) {
      calls.push(`client.once:${event}`);
    },
    on(event: string, _cb: (...args: unknown[]) => void) {
      calls.push(`client.on:${event}`);
    },
    async login(_token: string) {
      calls.push("client.login");
      return "fake-token";
    },
    destroy() {
      this.destroyCalled = true;
      calls.push("client.destroy");
    },
  };

  return { calls, mockRouter, mockRegister, mockClient };
}

function createBotClient(tracker: ReturnType<typeof createCallTracker>) {
  const logger = createMockLogger();
  const eventHandlers: IEventHandler[] = [
    { eventName: "channelCreate", execute: () => {} },
    { eventName: "ready", once: true, execute: () => {} },
  ];
  const botClient = new BotClient(
    tracker.mockRouter,
    tracker.mockRegister,
    logger,
    {
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
      ],
      partials: [Partials.Message, Partials.Channel],
    },
    eventHandlers,
  );
  Object.defineProperty(botClient, "client", {
    value: tracker.mockClient,
  });
  return botClient;
}

describe("discord-operation-receiver BotClient & DI Container", () => {
  it("createContainer() で 7 つの SlashCommandHandler と 10 個の EventHandler が全て解決される", async () => {
    const container = await createContainer();
    const cmdHandlers = container.getAll<ISlashCommandHandler>(
      DI_TYPES.SlashCommandHandler,
    );
    const evtHandlers = container.getAll<IEventHandler>(DI_TYPES.EventHandler);
    const bot = container.get<IBotClient>(DI_TYPES.BotClient);

    expect(cmdHandlers).toHaveLength(7);
    expect(evtHandlers).toHaveLength(10);
    expect(bot.client.options.intents.has(GatewayIntentBits.GuildMembers)).toBe(
      true,
    );
    bot.destroy();
  });

  it("commandRegister.register → slashCommandRouter.register → eventHandlers → client.login の順で呼ぶ", async () => {
    const tracker = createCallTracker();
    const botClient = createBotClient(tracker);

    let capturedCredentials: BotCredentials | undefined;
    tracker.mockRegister.register = async (creds) => {
      capturedCredentials = creds;
      tracker.calls.push("commandRegister.register");
    };

    await botClient.start({
      token: "test-token",
      clientId: "test-client-id",
    });

    expect(capturedCredentials).toEqual({
      token: "test-token",
      clientId: "test-client-id",
    });
    expect(tracker.calls).toEqual([
      "commandRegister.register",
      "slashCommandRouter.register",
      "client.on:channelCreate",
      "client.once:ready",
      "client.login",
    ]);

    botClient.destroy();
    expect(tracker.mockClient.destroyCalled).toBe(true);
  });
});
