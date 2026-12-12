import {
  CustomRoleId,
  PredefinedRoleId,
  RoleCustomRoleCommunityId,
  RoleId,
  RolePredefinedRoleCommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import { afterEach, describe, expect, it } from "vitest";
import { AuthHandler } from "../../src/handler/implement/AuthHandler.ts";
import { LogicTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { loadLocalConfig } from "../../src/infrastructure/config/Loaders.ts";

describe("AuthHandler & loadLocalConfig", () => {
  afterEach(() => {
    delete process.env.LOG_LEVEL;
    delete process.env.AUTH_DB_NAME;
  });

  it("getBoundPredefinedRole が RolePredefinedRoleDto を snake_case へ変換すること", async () => {
    const c = new Container();
    c.bind(LogicTypes.CustomRoleLogic).toConstantValue({});
    c.bind(LogicTypes.PredefinedRoleLogic).toConstantValue({
      getRolePredefinedRoleByRoleId: async () => ({
        roleId: new RoleId(11),
        predefinedRoleId: new PredefinedRoleId(2),
        communityId: new RolePredefinedRoleCommunityId(99),
      }),
    });
    c.bind(AuthHandler).toSelf();
    const handler = c.get(AuthHandler);

    let capturedRes: unknown;
    await handler.getBoundPredefinedRole(
      {
        request: { data: JSON.stringify({ community_id: 99, role_id: 11 }) },
      } as never,
      (_err, res) => {
        capturedRes = res ? JSON.parse(res.data) : undefined;
      },
    );

    expect(capturedRes).to.deep.equal({
      role_predefined_role: {
        role_id: 11,
        predefined_role_id: 2,
        community_id: 99,
      },
    });
  });

  it("getBoundCustomRole が RoleCustomRoleDto を snake_case へ変換すること", async () => {
    const c = new Container();
    c.bind(LogicTypes.CustomRoleLogic).toConstantValue({
      getRoleCustomRoleByRoleId: async () => ({
        roleId: new RoleId(12),
        customRoleId: new CustomRoleId(7),
        communityId: new RoleCustomRoleCommunityId(99),
      }),
    });
    c.bind(LogicTypes.PredefinedRoleLogic).toConstantValue({});
    c.bind(AuthHandler).toSelf();
    const handler = c.get(AuthHandler);

    let capturedRes: unknown;
    await handler.getBoundCustomRole(
      {
        request: { data: JSON.stringify({ community_id: 99, role_id: 12 }) },
      } as never,
      (_err, res) => {
        capturedRes = res ? JSON.parse(res.data) : undefined;
      },
    );

    expect(capturedRes).to.deep.equal({
      role_custom_role: {
        role_id: 12,
        custom_role_id: 7,
        community_id: 99,
      },
    });
  });

  it("loadLocalConfig が LOG_LEVEL と AUTH_DB_NAME を非同期解決すること", async () => {
    process.env.LOG_LEVEL = "error";
    process.env.AUTH_DB_NAME = "custom_auth_db";

    const config = await loadLocalConfig();
    expect(config.server.logLevel).to.equal("error");
    expect(config.database.database).to.equal("custom_auth_db");
  });
});
