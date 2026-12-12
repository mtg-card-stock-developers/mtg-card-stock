import {
  CommandCategoryType,
  CommandType,
  CommunityId,
  CustomRoleCommandIsAllow,
  CustomRoleCommunityId,
  CustomRoleId,
  CustomRoleName,
  RoleCustomRoleCommunityId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import { LogicErrorReason, RepositoryError } from "@mtg-card-stock/core/errors";
import type { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { CustomRoleLogic } from "../../src/logic/implement/CustomRoleLogic.ts";
import {
  createStubCustomRoleCommandRepository,
  createStubCustomRoleRepository,
  createStubRoleCustomRoleRepository,
  createTestContainer,
} from "../testHelpers.ts";

function communityId() {
  return new CommunityId(1);
}
function roleId() {
  return new RoleId(10);
}
function customRoleId() {
  return new CustomRoleId(20);
}
function customRoleName() {
  return new CustomRoleName("TestRole");
}
function commandCat() {
  return new CommandCategoryType(1);
}
function commandType() {
  return new CommandType(1);
}

describe("CustomRoleLogic", () => {
  let container: Container;
  let logic: CustomRoleLogic;

  function setupContainer(
    overrides: {
      customRoleRepo?: ReturnType<typeof createStubCustomRoleRepository>;
      customRoleCommandRepo?: ReturnType<
        typeof createStubCustomRoleCommandRepository
      >;
      roleCustomRoleRepo?: ReturnType<
        typeof createStubRoleCustomRoleRepository
      >;
    } = {},
  ) {
    container = createTestContainer();
    container.bind(CustomRoleLogic).toSelf();
    container
      .bind(RepoTypes.CustomRoleRepository)
      .toConstantValue(
        overrides.customRoleRepo ?? createStubCustomRoleRepository(),
      );
    container
      .bind(RepoTypes.CustomRoleCommandRepository)
      .toConstantValue(
        overrides.customRoleCommandRepo ??
          createStubCustomRoleCommandRepository(),
      );
    container
      .bind(RepoTypes.RoleCustomRoleRepository)
      .toConstantValue(
        overrides.roleCustomRoleRepo ?? createStubRoleCustomRoleRepository(),
      );
    logic = container.get(CustomRoleLogic);
  }

  describe("checkUserCommandPermission()", () => {
    it("userRoleIds が空のとき false を返すこと", async () => {
      setupContainer();
      const result = await logic.checkUserCommandPermission(
        communityId(),
        [],
        commandCat(),
        commandType(),
      );
      expect(result).to.be.false;
    });

    it("RoleCustomRoleRepository が空配列を返すとき false を返すこと", async () => {
      setupContainer({
        roleCustomRoleRepo: createStubRoleCustomRoleRepository({
          findByRoleIds: async () => [],
        }),
      });
      const result = await logic.checkUserCommandPermission(
        communityId(),
        [roleId()],
        commandCat(),
        commandType(),
      );
      expect(result).to.be.false;
    });

    it("権限ありのとき true を返すこと", async () => {
      setupContainer({
        roleCustomRoleRepo: createStubRoleCustomRoleRepository({
          findByRoleIds: async () => [
            {
              communityId: new RoleCustomRoleCommunityId(1),
              roleId: roleId(),
              customRoleId: customRoleId(),
            },
          ],
        }),
        customRoleCommandRepo: createStubCustomRoleCommandRepository({
          checkCommandPermission: async () => true,
        }),
      });
      const result = await logic.checkUserCommandPermission(
        communityId(),
        [roleId()],
        commandCat(),
        commandType(),
      );
      expect(result).to.be.true;
    });
  });

  describe("createCustomRole()", () => {
    it("同名カスタムロールが存在するとき ok: false / code: CUSTOM_ROLE_ALREADY_EXISTS を返すこと", async () => {
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findByName: async () => ({
            id: customRoleId(),
            communityId: new CustomRoleCommunityId(1),
            name: customRoleName(),
          }),
        }),
      });
      const result = await logic.createCustomRole(
        communityId(),
        customRoleName(),
      );
      expect(result.ok).to.be.false;
      if (!result.ok) {
        expect(result.code).to.equal(
          LogicErrorReason.CustomRole.ALREADY_EXISTS,
        );
      }
    });

    it("作成に成功したとき ok: true を返すこと", async () => {
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findByName: async () => undefined,
          create: async () => customRoleId(),
        }),
        customRoleCommandRepo: createStubCustomRoleCommandRepository({
          updateOrCreate: async () => true,
        }),
      });
      const result = await logic.createCustomRole(
        communityId(),
        customRoleName(),
      );
      expect(result.ok).to.be.true;
      expect(result.code).to.equal(LogicErrorReason.CustomRole.CREATED);
    });

    it("コマンド権限登録の一部が失敗したとき例外を伝播させてトランザクションをロールバックすること", async () => {
      let callCount = 0;
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findByName: async () => undefined,
          create: async () => customRoleId(),
        }),
        customRoleCommandRepo: createStubCustomRoleCommandRepository({
          updateOrCreate: async () => {
            callCount++;
            if (callCount === 2) {
              throw new Error("DB insert error");
            }
            return true;
          },
        }),
      });

      await expect(
        logic.createCustomRole(communityId(), customRoleName()),
      ).rejects.toBeInstanceOf(RepositoryError);
    });
  });

  describe("deleteCustomRole()", () => {
    it("存在しないとき ok: false / code: CUSTOM_ROLE_NOT_FOUND を返すこと", async () => {
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findById: async () => undefined,
        }),
      });
      const result = await logic.deleteCustomRole(
        communityId(),
        customRoleId(),
      );
      expect(result.ok).to.be.false;
      if (!result.ok) {
        expect(result.code).to.equal(LogicErrorReason.CustomRole.NOT_FOUND);
      }
    });
  });

  describe("bindRoleToCustomRole()", () => {
    it("既にバインド済みのとき ok: false / code: ROLE_CUSTOM_ROLE_ALREADY_BOUND を返すこと", async () => {
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findById: async () => ({
            id: customRoleId(),
            communityId: new CustomRoleCommunityId(1),
            name: customRoleName(),
          }),
        }),
        roleCustomRoleRepo: createStubRoleCustomRoleRepository({
          findByRoleId: async () => ({
            communityId: new RoleCustomRoleCommunityId(1),
            roleId: roleId(),
            customRoleId: customRoleId(),
          }),
        }),
      });
      const result = await logic.bindRoleToCustomRole(
        communityId(),
        roleId(),
        customRoleId(),
      );
      expect(result.ok).to.be.false;
      if (!result.ok) {
        expect(result.code).to.equal(
          LogicErrorReason.RoleCustomRole.ALREADY_BOUND,
        );
      }
    });

    it("バインド成功時に ok: true を返すこと", async () => {
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findById: async () => ({
            id: customRoleId(),
            communityId: new CustomRoleCommunityId(1),
            name: customRoleName(),
          }),
        }),
        roleCustomRoleRepo: createStubRoleCustomRoleRepository({
          findByRoleId: async () => undefined,
          create: async () => true,
        }),
      });
      const result = await logic.bindRoleToCustomRole(
        communityId(),
        roleId(),
        customRoleId(),
      );
      expect(result.ok).to.be.true;
      expect(result.code).to.equal(LogicErrorReason.RoleCustomRole.BOUND);
    });
  });

  describe("updateCommandPermission()", () => {
    it("カスタムロールが存在しないとき ok: false / code: CUSTOM_ROLE_NOT_FOUND を返すこと", async () => {
      setupContainer({
        customRoleRepo: createStubCustomRoleRepository({
          findById: async () => undefined,
        }),
      });
      const result = await logic.updateCommandPermission(
        communityId(),
        customRoleId(),
        commandCat(),
        commandType(),
        new CustomRoleCommandIsAllow(true),
      );
      expect(result.ok).to.be.false;
      if (!result.ok) {
        expect(result.code).to.equal(LogicErrorReason.CustomRole.NOT_FOUND);
      }
    });
  });
});
