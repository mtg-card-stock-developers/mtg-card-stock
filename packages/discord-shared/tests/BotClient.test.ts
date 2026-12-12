import "reflect-metadata";
import { GatewayIntentBits } from "discord.js";
import { Container } from "inversify";
import type { Logger } from "pino";
import { describe, expect, it, vi } from "vitest";
import type {
  DiscordBotClientOptions,
  DiscordConfig,
} from "../src/config/index.js";
import { SHARED_DI_TYPES } from "../src/DITypes.js";
import {
  BotClient,
  type ICommandRegister,
  type IEventHandler,
  type ISlashCommandRouter,
} from "../src/router/index.js";

type Listener = (...args: unknown[]) => void;
const listeners = (spy: { mock: { calls: unknown[][] } }, event: string) =>
  spy.mock.calls.filter(([ev]) => ev === event).map(([, fn]) => fn as Listener);

function setup(
  options: { config?: DiscordConfig; handlers?: IEventHandler[] } = {},
) {
  const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;
  const register = vi.fn(async () => {});
  const routerRegister = vi.fn();
  const container = new Container();
  container.bind<Logger>(SHARED_DI_TYPES.Logger).toConstantValue(logger);
  container
    .bind<DiscordBotClientOptions>(SHARED_DI_TYPES.BotClientOptions)
    .toConstantValue({ intents: [GatewayIntentBits.Guilds] });
  container
    .bind<ICommandRegister>(SHARED_DI_TYPES.CommandRegister)
    .toConstantValue({ register, registerForGuild: vi.fn() });
  container
    .bind<ISlashCommandRouter>(SHARED_DI_TYPES.SlashCommandRouter)
    .toConstantValue({ register: routerRegister });
  for (const h of options.handlers ?? []) {
    container
      .bind<IEventHandler>(SHARED_DI_TYPES.EventHandler)
      .toConstantValue(h);
  }
  if (options.config) {
    container
      .bind<DiscordConfig>(SHARED_DI_TYPES.DiscordConfig)
      .toConstantValue(options.config);
  }
  container.bind<BotClient>(SHARED_DI_TYPES.BotClient).to(BotClient);
  const bot = container.get<BotClient>(SHARED_DI_TYPES.BotClient);

  const onceSpy = vi
    .spyOn(bot.client, "once")
    .mockImplementation(() => bot.client);
  const onSpy = vi.spyOn(bot.client, "on").mockImplementation(() => bot.client);
  const loginSpy = vi
    .spyOn(bot.client, "login")
    .mockImplementation(async (tok) => tok ?? "");
  const destroySpy = vi
    .spyOn(bot.client, "destroy")
    .mockImplementation(async () => {});
  const spies = { once: onceSpy, on: onSpy };

  return { bot, logger, register, routerRegister, loginSpy, destroySpy, spies };
}

describe("BotClient", () => {
  it("start: 引数の credentials を register と login に渡し、router に client を渡す", async () => {
    const t = setup({ config: { botToken: "cfg-tok", clientId: "cfg-cid" } });
    const creds = { token: "arg-tok", clientId: "arg-cid" };
    await t.bot.start(creds);
    expect(t.register).toHaveBeenCalledWith(creds);
    expect(t.routerRegister).toHaveBeenCalledWith(t.bot.client);
    expect(t.loginSpy).toHaveBeenCalledWith("arg-tok");
  });

  it("start: 引数がなければ DiscordConfig にフォールバックする", async () => {
    const t = setup({ config: { botToken: "cfg-tok", clientId: "cfg-cid" } });
    await t.bot.start();
    expect(t.register).toHaveBeenCalledWith({
      token: "cfg-tok",
      clientId: "cfg-cid",
    });
    expect(t.loginSpy).toHaveBeenCalledWith("cfg-tok");
  });

  it("start: credentials も DiscordConfig もなければ reject し、register / login を呼ばない", async () => {
    const t = setup();
    await expect(t.bot.start()).rejects.toThrow(
      "BotCredentials must be passed to start()",
    );
    expect(t.register).not.toHaveBeenCalled();
    expect(t.loginSpy).not.toHaveBeenCalled();
  });

  it("start: once ハンドラは client.once、それ以外は client.on に登録し、execute に引数を渡す", async () => {
    const onceExec = vi.fn();
    const onExec = vi.fn();
    const t = setup({
      handlers: [
        { eventName: "guildDelete", once: true, execute: onceExec },
        { eventName: "guildCreate", execute: onExec },
      ],
    });
    await t.bot.start({ token: "tok", clientId: "cid" });

    const [onceListener] = listeners(t.spies.once, "guildDelete");
    const [onListener] = listeners(t.spies.on, "guildCreate");
    expect(listeners(t.spies.on, "guildDelete")).toHaveLength(0);
    expect(listeners(t.spies.once, "guildCreate")).toHaveLength(0);
    onceListener?.("g1");
    onListener?.("g2");
    expect(onceExec).toHaveBeenCalledWith("g1");
    expect(onExec).toHaveBeenCalledWith("g2");
  });

  it("start: ready ハンドラがなければデフォルトの ready リスナーを登録し logger.info を呼ぶ", async () => {
    const t = setup();
    await t.bot.start({ token: "tok", clientId: "cid" });
    const readyListeners = listeners(t.spies.once, "ready");
    expect(readyListeners).toHaveLength(1);
    readyListeners[0]?.({ user: { tag: "bot#0001" } });
    expect(t.logger.info).toHaveBeenCalledWith(
      { user: "bot#0001" },
      "Bot is ready!",
    );
  });

  it.each(["ready", "clientReady"] as const)(
    "start: '%s' ハンドラがあればデフォルトの ready リスナーを追加しない",
    async (eventName) => {
      const t = setup({
        handlers: [{ eventName, once: true, execute: vi.fn() }],
      });
      await t.bot.start({ token: "tok", clientId: "cid" });
      expect(listeners(t.spies.once, "ready")).toHaveLength(
        eventName === "ready" ? 1 : 0,
      );
      expect(t.logger.info).not.toHaveBeenCalled();
    },
  );

  it("destroy: client.destroy を1回呼ぶ", () => {
    const t = setup();
    t.bot.destroy();
    expect(t.destroySpy).toHaveBeenCalledTimes(1);
  });
});
