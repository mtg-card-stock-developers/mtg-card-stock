import "reflect-metadata";
import {
  CommandCategoryType,
  CommandType,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import type { Logger } from "pino";
import { describe, expect, it, vi } from "vitest";
import { SHARED_DI_TYPES } from "../src/DITypes.js";
import type { IBackendApiClient } from "../src/infrastructure/index.js";
import type { CommandOrModalInteraction } from "../src/presenter/index.js";
import {
  CommandPermissionGuard,
  checkCommandPermission,
  type ICommandPermissionGuard,
} from "../src/utils/index.js";

function createStubBackend(
  overrides: Partial<IBackendApiClient> = {},
): IBackendApiClient {
  return {
    getEnabledFeatures: async () => ["utility", "role"],
    communityGetId: async () => 10,
    getRoleIdByCommunityIdAndClientId: async () => 100,
    checkCustomRolePermission: async () => false,
    checkPredefinedRolePermission: async () => false,
    ...overrides,
  } as unknown as IBackendApiClient;
}

describe("CommandPermissionGuard & checkCommandPermission", () => {
  it("guildId が無い（DM実行）場合は NO_PERMISSION で拒否する", async () => {
    const interaction = {
      guildId: null,
      user: { id: "111" },
    } as unknown as CommandOrModalInteraction;

    const res = await checkCommandPermission(
      interaction,
      createStubBackend(),
      CommandCategoryType.Basic.getValue(),
      CommandType.Waiwai.getValue(),
    );

    expect(res).toEqual({ hasPermission: false, reason: "NO_PERMISSION" });
  });

  it("Feature Toggle が OFF の場合はサーバーオーナーであっても FEATURE_DISABLED で拒否する", async () => {
    const interaction = {
      guildId: "999",
      guild: { ownerId: "111" },
      user: { id: "111" },
    } as unknown as CommandOrModalInteraction;

    const backend = createStubBackend({
      getEnabledFeatures: async () => [],
    });

    const res = await checkCommandPermission(
      interaction,
      backend,
      CommandCategoryType.Basic.getValue(),
      CommandType.Waiwai.getValue(),
    );

    expect(res).toEqual({ hasPermission: false, reason: "FEATURE_DISABLED" });
  });

  it("サーバーオーナーの場合は無条件で許可しつつ解決済み communityId も返す", async () => {
    const interaction = {
      guildId: "999",
      guild: { ownerId: "111" },
      user: { id: "111" },
    } as unknown as CommandOrModalInteraction;

    const res = await checkCommandPermission(
      interaction,
      createStubBackend({ communityGetId: async () => 42 }),
      CommandCategoryType.System.getValue(),
      CommandType.FeatureToggle.getValue(),
    );

    expect(res).toEqual({ hasPermission: true, communityId: 42 });
  });

  it("featureNameOverride 指定時に指定 Feature 名の ON/OFF を判定し communityId を返す", async () => {
    const interaction = {
      guildId: "999",
      user: { id: "222" },
      member: { roles: ["333"] },
    } as unknown as CommandOrModalInteraction;

    const disabledRes = await checkCommandPermission(
      interaction,
      createStubBackend({ getEnabledFeatures: async () => ["utility"] }),
      CommandCategoryType.Basic.getValue(),
      CommandType.Waiwai.getValue(),
      "custom-feature",
    );
    expect(disabledRes).toEqual({
      hasPermission: false,
      reason: "FEATURE_DISABLED",
    });

    const allowedRes = await checkCommandPermission(
      interaction,
      createStubBackend({
        communityGetId: async () => 77,
        getEnabledFeatures: async () => ["custom-feature"],
        checkPredefinedRolePermission: async () => true,
      }),
      CommandCategoryType.Basic.getValue(),
      CommandType.Waiwai.getValue(),
      "custom-feature",
    );
    expect(allowedRes).toEqual({ hasPermission: true, communityId: 77 });
  });

  it("DI 経由の CommandPermissionGuard でバックエンド障害発生時はエラーログを出力し BACKEND_ERROR を返す", async () => {
    const errorLogSpy = vi.fn();
    const container = new Container();
    container.bind<Logger>(SHARED_DI_TYPES.Logger).toConstantValue({
      error: errorLogSpy,
      warn: vi.fn(),
      info: vi.fn(),
    } as unknown as Logger);
    container
      .bind<IBackendApiClient>(SHARED_DI_TYPES.BackendApiClient)
      .toConstantValue(
        createStubBackend({
          getEnabledFeatures: async () => {
            throw new Error("UNAVAILABLE: backend down");
          },
        }),
      );
    container
      .bind<ICommandPermissionGuard>(SHARED_DI_TYPES.CommandPermissionGuard)
      .to(CommandPermissionGuard);

    const guard = container.get<ICommandPermissionGuard>(
      SHARED_DI_TYPES.CommandPermissionGuard,
    );

    const interaction = {
      guildId: "999",
      user: { id: "222" },
    } as unknown as CommandOrModalInteraction;

    const res = await guard.check(
      interaction,
      CommandCategoryType.Basic.getValue(),
      CommandType.Waiwai.getValue(),
    );

    expect(res).toEqual({ hasPermission: false, reason: "BACKEND_ERROR" });
    expect(errorLogSpy).toHaveBeenCalledOnce();
  });
});
