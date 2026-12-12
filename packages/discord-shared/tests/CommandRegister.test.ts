import "reflect-metadata";
import { BotFeaturesConst } from "@mtg-card-stock/core/entities/constants";
import { type REST, Routes, SlashCommandBuilder } from "discord.js";
import { Container } from "inversify";
import type { Logger } from "pino";
import { describe, expect, it, vi } from "vitest";
import type { DiscordConfig } from "../src/config/index.js";
import { SHARED_DI_TYPES } from "../src/DITypes.js";
import type { IBackendApiClient } from "../src/infrastructure/index.js";
import {
  CommandRegister,
  type ISlashCommandHandler,
} from "../src/router/index.js";

class MockRestCommandRegister extends CommandRegister {
  public readonly put = vi.fn(async (_route: string, _opts: unknown) => {});
  public readonly createRestTokens: string[] = [];
  protected override createRest(token: string): REST {
    this.createRestTokens.push(token);
    return { put: this.put } as unknown as REST;
  }
}

function handler(featureName: string, name: string): ISlashCommandHandler {
  return {
    featureName,
    commandDefinition: new SlashCommandBuilder()
      .setName(name)
      .setDescription(name),
    handle: async () => {},
  };
}

function setup(options: {
  config?: DiscordConfig;
  getEnabledFeatures?: () => Promise<string[]>;
}) {
  const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;
  const getEnabledFeatures = vi.fn(
    options.getEnabledFeatures ?? (async () => []),
  );
  const container = new Container();
  container.bind<Logger>(SHARED_DI_TYPES.Logger).toConstantValue(logger);
  container
    .bind<IBackendApiClient>(SHARED_DI_TYPES.BackendApiClient)
    .toConstantValue({ getEnabledFeatures } as unknown as IBackendApiClient);
  if (options.config) {
    container
      .bind<DiscordConfig>(SHARED_DI_TYPES.DiscordConfig)
      .toConstantValue(options.config);
  }
  for (const h of [
    handler(BotFeaturesConst.Names.SYSTEM, "sys-cmd"),
    handler(BotFeaturesConst.Names.UTILITY, "util-cmd"),
    handler(BotFeaturesConst.Names.ROLE, "role-cmd"),
  ]) {
    container
      .bind<ISlashCommandHandler>(SHARED_DI_TYPES.SlashCommandHandler)
      .toConstantValue(h);
  }
  container.bind(MockRestCommandRegister).toSelf();
  const reg = container.get(MockRestCommandRegister);
  return { reg, logger, getEnabledFeatures };
}

const cfg: DiscordConfig = { botToken: "cfg-tok", clientId: "cfg-cid" };
const bodyNames = (opts: unknown) =>
  (opts as { body: { name: string }[] }).body.map((c) => c.name);

describe("CommandRegister", () => {
  describe("register", () => {
    it("引数 credentials を DiscordConfig より優先して使う", async () => {
      const { reg } = setup({ config: cfg });
      await reg.register({ token: "arg-tok", clientId: "arg-cid" });
      expect(reg.createRestTokens).toEqual(["arg-tok"]);
      expect(reg.put).toHaveBeenCalledTimes(1);
      expect(reg.put.mock.calls[0]?.[0]).toBe(
        Routes.applicationCommands("arg-cid"),
      );
      expect(bodyNames(reg.put.mock.calls[0]?.[1])).toEqual([
        "sys-cmd",
        "util-cmd",
        "role-cmd",
      ]);
    });

    it("引数がないとき DiscordConfig の botToken / clientId にフォールバックする", async () => {
      const { reg } = setup({ config: cfg });
      await reg.register();
      expect(reg.createRestTokens).toEqual(["cfg-tok"]);
      expect(reg.put.mock.calls[0]?.[0]).toBe(
        Routes.applicationCommands("cfg-cid"),
      );
    });

    it("引数も DiscordConfig もないときエラーで reject する", async () => {
      const { reg } = setup({});
      await expect(reg.register()).rejects.toThrow(
        "BotCredentials must be passed or bound via SHARED_DI_TYPES.DiscordConfig",
      );
      expect(reg.put).not.toHaveBeenCalled();
    });

    it("rest.put が失敗したら logger.error を出して同じエラーを投げ直す", async () => {
      const { reg, logger } = setup({ config: cfg });
      const err = new Error("discord down");
      reg.put.mockRejectedValueOnce(err);
      await expect(reg.register()).rejects.toBe(err);
      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({ err }),
        "Failed to register global slash commands",
      );
    });
  });

  describe("registerForGuild", () => {
    it("SYSTEM と有効機能のコマンドだけをギルドに登録する", async () => {
      const { reg, getEnabledFeatures } = setup({
        config: cfg,
        getEnabledFeatures: async () => [BotFeaturesConst.Names.UTILITY],
      });
      await reg.registerForGuild("guild-1");
      expect(getEnabledFeatures).toHaveBeenCalledWith("guild-1");
      expect(reg.put.mock.calls[0]?.[0]).toBe(
        Routes.applicationGuildCommands("cfg-cid", "guild-1"),
      );
      expect(bodyNames(reg.put.mock.calls[0]?.[1])).toEqual([
        "sys-cmd",
        "util-cmd",
      ]);
    });

    it("getEnabledFeatures が失敗したら logger.error を出し put せずに resolve する", async () => {
      const err = new Error("backend down");
      const { reg, logger } = setup({
        config: cfg,
        getEnabledFeatures: async () => {
          throw err;
        },
      });
      await expect(reg.registerForGuild("guild-2")).resolves.toBeUndefined();
      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({ err, guildId: "guild-2" }),
        expect.any(String),
      );
      expect(reg.put).not.toHaveBeenCalled();
    });
  });
});
