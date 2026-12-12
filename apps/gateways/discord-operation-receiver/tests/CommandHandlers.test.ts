import "reflect-metadata";
import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import { ServiceType } from "@mtg-card-stock/core/entities/vo";
import {
  AlreadyExistsError,
  LogicErrorReason,
} from "@mtg-card-stock/core/errors";
import type {
  IBackendApiClient,
  RoleEntry,
} from "@mtg-card-stock/discord-shared/infrastructure";
import type { ICommandRegister } from "@mtg-card-stock/discord-shared/router";
import { Collection } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { DI_TYPES } from "../src/DITypes.ts";
import { FeatureToggleHandler } from "../src/handler/implement/commands/FeatureToggleHandler.ts";
import { RoleCreateHandler } from "../src/handler/implement/commands/RoleCreateHandler.ts";
import { RoleDeleteHandler } from "../src/handler/implement/commands/RoleDeleteHandler.ts";
import { GuildSyncService } from "../src/service/implement/GuildSyncService.ts";
import { createMockPresenter, createTestContainer } from "./testHelpers.ts";

describe("discord-operation-receiver Command Handlers & GuildSyncService", () => {
  describe("FeatureToggleHandler", () => {
    it("setFeatureToggle 成功後に commandRegister.registerForGuild(guildId) を呼び出す", async () => {
      const registerForGuildSpy = vi.fn(async () => {});
      const channelSent: unknown[] = [];

      const container = createTestContainer();
      container
        .bind(DI_TYPES.CommandPresenter)
        .toConstantValue(createMockPresenter());
      container
        .bind<() => ICommandRegister>(DI_TYPES.CommandRegisterFactory)
        .toConstantValue(() => ({
          register: vi.fn(),
          registerForGuild: registerForGuildSpy,
        }));
      container
        .bind<IBackendApiClient>(DI_TYPES.BackendApiClient)
        .toConstantValue({
          communityGetId: async () => 10,
          getAllBotFeatures: async () => [
            { id: 1, name: "utility", description: "Utility feature" },
          ],
          getEnabledFeatures: async () => [],
          setFeatureToggle: async () => true,
        } as unknown as IBackendApiClient);
      container.bind(DI_TYPES.FeatureToggleHandler).to(FeatureToggleHandler);

      const handler = container.get<FeatureToggleHandler>(
        DI_TYPES.FeatureToggleHandler,
      );

      const buttonInteraction = {
        user: { id: "owner-1" },
        customId: "enable",
        replied: false,
        deferred: false,
        isButton: () => true,
        update: vi.fn(async () => {}),
      };

      const selectInteraction = {
        user: { id: "owner-1" },
        values: ["utility"],
        replied: false,
        deferred: false,
        isStringSelectMenu: () => true,
        update: vi.fn(async () => {}),
        message: {
          awaitMessageComponent: vi.fn(async () => buttonInteraction),
        },
      };

      const interaction = {
        guildId: "guild-777",
        guild: { ownerId: "owner-1" },
        user: { id: "owner-1" },
        deferred: false,
        replied: false,
        channel: {
          send: vi.fn(async (msg) => {
            channelSent.push(msg);
          }),
        },
        deferReply: vi.fn(async function (this: any) {
          this.deferred = true;
        }),
        editReply: vi.fn(async () => ({
          awaitMessageComponent: vi.fn(async () => selectInteraction),
        })),
      } as any;

      await handler.handle(interaction);

      expect(registerForGuildSpy).toHaveBeenCalledWith("guild-777");
      expect(channelSent).toHaveLength(1);
    });

    it("setFeatureToggle のバックエンド例外時に TIMEOUT ではなく BACKEND_COMMUNICATION_FAILED を返す", async () => {
      const container = createTestContainer();
      container
        .bind(DI_TYPES.CommandPresenter)
        .toConstantValue(createMockPresenter());
      container
        .bind<() => ICommandRegister>(DI_TYPES.CommandRegisterFactory)
        .toConstantValue(() => ({
          register: vi.fn(),
          registerForGuild: vi.fn(),
        }));
      container
        .bind<IBackendApiClient>(DI_TYPES.BackendApiClient)
        .toConstantValue({
          communityGetId: async () => 10,
          getAllBotFeatures: async () => [
            { id: 1, name: "utility", description: "Utility feature" },
          ],
          getEnabledFeatures: async () => [],
          setFeatureToggle: async () => {
            throw new Error("gRPC UNAVAILABLE");
          },
        } as unknown as IBackendApiClient);
      container.bind(DI_TYPES.FeatureToggleHandler).to(FeatureToggleHandler);

      const handler = container.get<FeatureToggleHandler>(
        DI_TYPES.FeatureToggleHandler,
      );

      let buttonUpdatePayload: any = null;
      const buttonInteraction = {
        user: { id: "owner-1" },
        customId: "enable",
        replied: false,
        deferred: false,
        isButton: () => true,
        update: vi.fn(async (payload) => {
          buttonUpdatePayload = payload;
        }),
      };

      const selectInteraction = {
        user: { id: "owner-1" },
        values: ["utility"],
        replied: false,
        deferred: false,
        isStringSelectMenu: () => true,
        update: vi.fn(async () => {}),
        message: {
          awaitMessageComponent: vi.fn(async () => buttonInteraction),
        },
      };

      const interaction = {
        guildId: "guild-777",
        guild: { ownerId: "owner-1" },
        user: { id: "owner-1" },
        deferred: false,
        replied: false,
        deferReply: vi.fn(async function (this: any) {
          this.deferred = true;
        }),
        editReply: vi.fn(async () => ({
          awaitMessageComponent: vi.fn(async () => selectInteraction),
        })),
      } as any;

      await handler.handle(interaction);

      expect(buttonUpdatePayload).toEqual({
        content: MESSAGES.ja.COMMON.BACKEND_COMMUNICATION_FAILED,
        components: [],
      });
    });
  });

  describe("RoleCreateHandler & RoleDeleteHandler", () => {
    it("RoleCreateHandler は LogicResult 失敗と AppError の双方でドメインエラー理由を表示し communityGetId を重複呼び出ししない", async () => {
      let communityGetIdCount = 0;
      let throwAppError = false;
      const presenter = createMockPresenter();

      const container = createTestContainer();
      container.bind(DI_TYPES.CommandPresenter).toConstantValue(presenter);
      container
        .bind<IBackendApiClient>(DI_TYPES.BackendApiClient)
        .toConstantValue({
          getEnabledFeatures: async () => ["role"],
          communityGetId: async () => {
            communityGetIdCount++;
            return 12;
          },
          createCustomRole: async () => {
            if (throwAppError) {
              throw new AlreadyExistsError(
                LogicErrorReason.CustomRole.ALREADY_EXISTS,
              );
            }
            return {
              ok: false,
              code: LogicErrorReason.CustomRole.ALREADY_EXISTS,
              data: "",
            };
          },
        } as unknown as IBackendApiClient);
      container.bind(DI_TYPES.RoleCreateHandler).to(RoleCreateHandler);

      const handler = container.get<RoleCreateHandler>(
        DI_TYPES.RoleCreateHandler,
      );

      const makeInteraction = () =>
        ({
          guildId: "guild-1",
          guild: { ownerId: "owner-1" },
          user: { id: "owner-1" },
          deferred: false,
          replied: false,
          options: { getString: () => "DupRole" },
          deferReply: vi.fn(async function (this: any) {
            this.deferred = true;
          }),
        }) as any;

      await handler.handle(makeInteraction());
      expect(communityGetIdCount).toBe(1);
      expect(presenter.lastError?.content).toContain(
        MESSAGES.ja.REASONS.CUSTOM_ROLE_ALREADY_EXISTS,
      );

      presenter.lastError = null;
      throwAppError = true;
      await handler.handle(makeInteraction());
      const secondError = presenter.lastError as { content: string } | null;
      expect(secondError?.content).toContain(
        MESSAGES.ja.REASONS.CUSTOM_ROLE_ALREADY_EXISTS,
      );
    });

    it("RoleDeleteHandler は awaitMessageComponent タイムアウト時のみ TIMEOUT を返す", async () => {
      const container = createTestContainer();
      container
        .bind(DI_TYPES.CommandPresenter)
        .toConstantValue(createMockPresenter());
      container
        .bind<IBackendApiClient>(DI_TYPES.BackendApiClient)
        .toConstantValue({
          getEnabledFeatures: async () => ["role"],
          communityGetId: async () => 12,
          getAllCustomRoles: async () => [
            { id: "1", community_id: "12", name: "Mod" },
          ],
        } as unknown as IBackendApiClient);
      container.bind(DI_TYPES.RoleDeleteHandler).to(RoleDeleteHandler);

      const handler = container.get<RoleDeleteHandler>(
        DI_TYPES.RoleDeleteHandler,
      );

      const editCalls: any[] = [];
      const interaction = {
        guildId: "guild-1",
        guild: { ownerId: "owner-1" },
        user: { id: "owner-1" },
        deferred: false,
        replied: false,
        deferReply: vi.fn(async function (this: any) {
          this.deferred = true;
        }),
        editReply: vi.fn(async (payload) => {
          editCalls.push(payload);
          return {
            awaitMessageComponent: async () => {
              throw new Error(
                "Collector received no interactions before ending",
              );
            },
          };
        }),
      } as any;

      await handler.handle(interaction);

      expect(editCalls.at(-1)).toEqual({
        content: MESSAGES.ja.COMMON.TIMEOUT,
        components: [],
      });
    });
  });

  describe("GuildSyncService", () => {
    it("ServiceType.Discord と RoleCategoryType VO の値でロール・チャンネル・メンバーを同期する", async () => {
      let syncedRoles: any[] = [];
      const container = createTestContainer();
      container
        .bind<IBackendApiClient>(DI_TYPES.BackendApiClient)
        .toConstantValue({
          communityGetId: async () => 99,
          roleBulkCreate: async (roles: RoleEntry[]) => {
            syncedRoles = roles;
            return true;
          },
          channelBulkCreate: async () => true,
          userBulkCreate: async () => true,
        } as unknown as IBackendApiClient);
      container.bind(DI_TYPES.GuildSyncService).to(GuildSyncService);

      const svc = container.get<GuildSyncService>(DI_TYPES.GuildSyncService);

      const rolesCache = new Collection<string, any>();
      rolesCache.set("1001", { id: "1001" });

      const guild = {
        id: "2001",
        roles: { cache: rolesCache },
        channels: { cache: new Collection() },
        members: { fetch: async () => new Collection() },
      } as any;

      await svc.syncGuildData(guild);

      expect(syncedRoles).toEqual([
        {
          clientType: ServiceType.Discord.getValue(),
          clientId: 1001n,
          communityId: 99,
          roleType: 0,
        },
      ]);
    });
  });
});
