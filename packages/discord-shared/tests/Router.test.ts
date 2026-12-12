import "reflect-metadata";
import { EventEmitter } from "node:events";
import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import { BotFeaturesConst } from "@mtg-card-stock/core/entities/constants";
import {
  type Client,
  GatewayIntentBits,
  type REST,
  Routes,
  SlashCommandBuilder,
} from "discord.js";
import { Container } from "inversify";
import type { Logger } from "pino";
import { describe, expect, it, vi } from "vitest";
import type {
  DiscordBotClientOptions,
  DiscordConfig,
} from "../src/config/index.js";
import { SHARED_DI_TYPES } from "../src/DITypes.js";
import type { IBackendApiClient } from "../src/infrastructure/index.js";
import type { ICommandPresenter } from "../src/presenter/index.js";
import {
  BotClient,
  CommandRegister,
  type IBotClient,
  type ICommandRegister,
  type IEventHandler,
  type ISlashCommandHandler,
  type ISlashCommandRouter,
  SlashCommandRouter,
} from "../src/router/index.js";

function createMockLogger(): Logger {
  return {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    fatal: vi.fn(),
    trace: vi.fn(),
  } as unknown as Logger;
}

class TestableCommandRegister extends CommandRegister {
  public putCalls: { route: string; body: unknown }[] = [];
  protected override createRest(_token: string): REST {
    return {
      put: async (route: string, options: { body: unknown }) => {
        this.putCalls.push({ route, body: options.body });
        return options.body;
      },
    } as unknown as REST;
  }
}

describe("Shared Router Components", () => {
  describe("CommandRegister", () => {
    it("DiscordConfig 注入のみで register() と registerForGuild(guildId) が動作し、SYSTEM と有効機能のみ登録する", async () => {
      const sysHandler: ISlashCommandHandler = {
        featureName: BotFeaturesConst.Names.SYSTEM,
        commandDefinition: new SlashCommandBuilder()
          .setName("feature-toggle")
          .setDescription("Toggle features"),
        handle: async () => {},
      };
      const utilHandler: ISlashCommandHandler = {
        featureName: BotFeaturesConst.Names.UTILITY,
        commandDefinition: new SlashCommandBuilder()
          .setName("waiwai")
          .setDescription("Waiwai"),
        handle: async () => {},
      };
      const roleHandler: ISlashCommandHandler = {
        featureName: BotFeaturesConst.Names.ROLE,
        commandDefinition: new SlashCommandBuilder()
          .setName("role-create")
          .setDescription("Role create"),
        handle: async () => {},
      };

      const container = new Container();
      container
        .bind<Logger>(SHARED_DI_TYPES.Logger)
        .toConstantValue(createMockLogger());
      container
        .bind<DiscordConfig>(SHARED_DI_TYPES.DiscordConfig)
        .toConstantValue({ botToken: "tok", clientId: "cid-1" });
      container
        .bind<IBackendApiClient>(SHARED_DI_TYPES.BackendApiClient)
        .toConstantValue({
          getEnabledFeatures: async () => [BotFeaturesConst.Names.UTILITY],
        } as unknown as IBackendApiClient);
      container
        .bind<ISlashCommandHandler>(SHARED_DI_TYPES.SlashCommandHandler)
        .toConstantValue(sysHandler);
      container
        .bind<ISlashCommandHandler>(SHARED_DI_TYPES.SlashCommandHandler)
        .toConstantValue(utilHandler);
      container
        .bind<ISlashCommandHandler>(SHARED_DI_TYPES.SlashCommandHandler)
        .toConstantValue(roleHandler);
      container
        .bind<ICommandRegister>(SHARED_DI_TYPES.CommandRegister)
        .to(TestableCommandRegister);

      const reg = container.get<TestableCommandRegister>(
        SHARED_DI_TYPES.CommandRegister,
      );

      await reg.register();
      expect(reg.putCalls[0]?.route).toBe(Routes.applicationCommands("cid-1"));
      expect(
        ((reg.putCalls[0]?.body ?? []) as { name: string }[]).map(
          (c) => c.name,
        ),
      ).toEqual(["feature-toggle", "waiwai", "role-create"]);

      await reg.registerForGuild("guild-99");
      expect(reg.putCalls[1]?.route).toBe(
        Routes.applicationGuildCommands("cid-1", "guild-99"),
      );
      expect(
        ((reg.putCalls[1]?.body ?? []) as { name: string }[]).map(
          (c) => c.name,
        ),
      ).toEqual(["feature-toggle", "waiwai"]);
    });
  });

  describe("SlashCommandRouter", () => {
    it("ChatInputCommand と ModalSubmit (matchesModalCustomId / modalCustomIdPrefix) をルーティングし、未登録・例外時に MESSAGES を返す", async () => {
      const handleCmd = vi.fn(async () => {});
      const handleModal = vi.fn(async () => {});
      const replyError = vi.fn(async () => {});

      const cmdHandler: ISlashCommandHandler = {
        featureName: BotFeaturesConst.Names.UTILITY,
        commandDefinition: new SlashCommandBuilder()
          .setName("sample-command")
          .setDescription("Sample command"),
        handle: handleCmd,
        matchesModalCustomId: (id) => id.startsWith("sampleModal:"),
        handleModalSubmit: handleModal,
      };
      const failHandler: ISlashCommandHandler = {
        featureName: BotFeaturesConst.Names.UTILITY,
        commandDefinition: new SlashCommandBuilder()
          .setName("boom")
          .setDescription("Boom"),
        handle: async () => {
          throw new Error("boom");
        },
      };

      const container = new Container();
      container
        .bind<Logger>(SHARED_DI_TYPES.Logger)
        .toConstantValue(createMockLogger());
      container
        .bind<ICommandPresenter>(SHARED_DI_TYPES.CommandPresenter)
        .toConstantValue({
          reply: vi.fn(),
          replyError,
        });
      container
        .bind<ISlashCommandHandler>(SHARED_DI_TYPES.SlashCommandHandler)
        .toConstantValue(cmdHandler);
      container
        .bind<ISlashCommandHandler>(SHARED_DI_TYPES.SlashCommandHandler)
        .toConstantValue(failHandler);
      container
        .bind<ISlashCommandRouter>(SHARED_DI_TYPES.SlashCommandRouter)
        .to(SlashCommandRouter);

      const router = container.get<ISlashCommandRouter>(
        SHARED_DI_TYPES.SlashCommandRouter,
      );
      const emitter = new EventEmitter();
      router.register(emitter as unknown as Client<boolean>);

      // 1. Known command
      const chatOk = {
        commandName: "sample-command",
        isChatInputCommand: () => true,
        isModalSubmit: () => false,
      };
      emitter.emit("interactionCreate", chatOk);
      await new Promise((r) => setImmediate(r));
      expect(handleCmd).toHaveBeenCalledWith(chatOk);

      // 2. Modal submit
      const modalInteraction = {
        customId: "sampleModal:1",
        isChatInputCommand: () => false,
        isModalSubmit: () => true,
      };
      emitter.emit("interactionCreate", modalInteraction);
      await new Promise((r) => setImmediate(r));
      expect(handleModal).toHaveBeenCalledWith(modalInteraction);

      // 3. Unknown command -> MESSAGES.ja.COMMON.UNKNOWN_COMMAND
      const unknownInteraction = {
        commandName: "nope",
        isChatInputCommand: () => true,
        isModalSubmit: () => false,
      };
      emitter.emit("interactionCreate", unknownInteraction);
      await new Promise((r) => setImmediate(r));
      expect(replyError).toHaveBeenCalledWith(unknownInteraction, {
        content: MESSAGES.ja.COMMON.UNKNOWN_COMMAND,
      });

      // 4. Throwing handler -> MESSAGES.ja.COMMON.INTERNAL_ERROR
      const boomInteraction = {
        commandName: "boom",
        isChatInputCommand: () => true,
        isModalSubmit: () => false,
      };
      emitter.emit("interactionCreate", boomInteraction);
      await new Promise((r) => setImmediate(r));
      expect(replyError).toHaveBeenCalledWith(boomInteraction, {
        content: MESSAGES.ja.COMMON.INTERNAL_ERROR,
      });
    });
  });

  describe("BotClient", () => {
    it("BotClientOptions の intents と multiInject された EventHandler を動的に登録する", async () => {
      const calls: string[] = [];
      const container = new Container();
      container
        .bind<Logger>(SHARED_DI_TYPES.Logger)
        .toConstantValue(createMockLogger());
      container
        .bind<DiscordBotClientOptions>(SHARED_DI_TYPES.BotClientOptions)
        .toConstantValue({ intents: [GatewayIntentBits.Guilds] });
      container
        .bind<ICommandRegister>(SHARED_DI_TYPES.CommandRegister)
        .toConstantValue({
          register: async () => {
            calls.push("register");
          },
          registerForGuild: async () => {},
        });
      container
        .bind<ISlashCommandRouter>(SHARED_DI_TYPES.SlashCommandRouter)
        .toConstantValue({
          register: () => {
            calls.push("router");
          },
        });
      container
        .bind<IEventHandler>(SHARED_DI_TYPES.EventHandler)
        .toConstantValue({
          eventName: "ready",
          once: true,
          execute: () => {},
        });
      container
        .bind<IEventHandler>(SHARED_DI_TYPES.EventHandler)
        .toConstantValue({
          eventName: "guildCreate",
          execute: () => {},
        });
      container.bind<IBotClient>(SHARED_DI_TYPES.BotClient).to(BotClient);

      const bot = container.get<IBotClient>(SHARED_DI_TYPES.BotClient);
      expect(bot.client.options.intents.has(GatewayIntentBits.Guilds)).toBe(
        true,
      );
      expect(
        bot.client.options.intents.has(GatewayIntentBits.GuildMembers),
      ).toBe(false);

      const onceSpy = vi.spyOn(bot.client, "once").mockImplementation((ev) => {
        calls.push(`once:${String(ev)}`);
        return bot.client;
      });
      const onSpy = vi.spyOn(bot.client, "on").mockImplementation((ev) => {
        calls.push(`on:${String(ev)}`);
        return bot.client;
      });
      vi.spyOn(bot.client, "login").mockImplementation(async (tok) => {
        calls.push(`login:${tok}`);
        return tok ?? "";
      });

      await bot.start({ token: "my-token", clientId: "my-cid" });

      expect(calls).toEqual([
        "register",
        "router",
        "once:ready",
        "on:guildCreate",
        "login:my-token",
      ]);
      onceSpy.mockRestore();
      onSpy.mockRestore();
      bot.destroy();
    });
  });
});
