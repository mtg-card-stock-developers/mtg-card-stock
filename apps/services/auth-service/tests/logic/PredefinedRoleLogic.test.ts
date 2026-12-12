import {
  CommandCategoryType,
  CommandType,
  CommunityId,
  PredefinedRoleId,
  PredefinedRoleName,
  RoleId,
  RolePredefinedRoleCommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { LogicErrorReason } from "@mtg-card-stock/core/errors";
import type { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { PredefinedRoleLogic } from "../../src/logic/implement/PredefinedRoleLogic.ts";
import {
  createStubPredefinedRoleCommandRepository,
  createStubPredefinedRoleRepository,
  createStubRolePredefinedRoleRepository,
  createTestContainer,
} from "../testHelpers.ts";

function communityId() {
  return new CommunityId(1);
}
function roleId() {
  return new RoleId(10);
}
function predefinedRoleId() {
  return new PredefinedRoleId(5);
}
function commandCat() {
  return new CommandCategoryType(1);
}
function commandType() {
  return new CommandType(1);
}

describe("PredefinedRoleLogic", () => {
  let container: Container;
  let logic: PredefinedRoleLogic;

  function setupContainer(
    overrides: {
      predefinedRoleRepo?: ReturnType<
        typeof createStubPredefinedRoleRepository
      >;
      predefinedRoleCommandRepo?: ReturnType<
        typeof createStubPredefinedRoleCommandRepository
      >;
      rolePredefinedRoleRepo?: ReturnType<
        typeof createStubRolePredefinedRoleRepository
      >;
    } = {},
  ) {
    container = createTestContainer();
    container.bind(PredefinedRoleLogic).toSelf();
    container
      .bind(RepoTypes.PredefinedRoleRepository)
      .toConstantValue(
        overrides.predefinedRoleRepo ?? createStubPredefinedRoleRepository(),
      );
    container
      .bind(RepoTypes.PredefinedRoleCommandRepository)
      .toConstantValue(
        overrides.predefinedRoleCommandRepo ??
          createStubPredefinedRoleCommandRepository(),
      );
    container
      .bind(RepoTypes.RolePredefinedRoleRepository)
      .toConstantValue(
        overrides.rolePredefinedRoleRepo ??
          createStubRolePredefinedRoleRepository(),
      );
    logic = container.get(PredefinedRoleLogic);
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

    it("RolePredefinedRoleRepository が空配列を返すとき false を返すこと", async () => {
      setupContainer({
        rolePredefinedRoleRepo: createStubRolePredefinedRoleRepository({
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
        rolePredefinedRoleRepo: createStubRolePredefinedRoleRepository({
          findByRoleIds: async () => [
            {
              communityId: new RolePredefinedRoleCommunityId(1),
              roleId: roleId(),
              predefinedRoleId: predefinedRoleId(),
            },
          ],
        }),
        predefinedRoleCommandRepo: createStubPredefinedRoleCommandRepository({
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

  describe("bindRoleToPredefinedRole()", () => {
    it("既にバインド済みのとき ok: false / code: PREDEFINED_ROLE_ALREADY_BOUND を返すこと", async () => {
      setupContainer({
        rolePredefinedRoleRepo: createStubRolePredefinedRoleRepository({
          findByRoleId: async () => ({
            communityId: new RolePredefinedRoleCommunityId(1),
            roleId: roleId(),
            predefinedRoleId: predefinedRoleId(),
          }),
        }),
      });
      const result = await logic.bindRoleToPredefinedRole(
        roleId(),
        predefinedRoleId(),
        communityId(),
      );
      expect(result.ok).to.be.false;
      if (!result.ok) {
        expect(result.code).to.equal(
          LogicErrorReason.PredefinedRole.ALREADY_BOUND,
        );
      }
    });

    it("バインド成功時に ok: true を返すこと", async () => {
      setupContainer({
        rolePredefinedRoleRepo: createStubRolePredefinedRoleRepository({
          findByRoleId: async () => undefined,
          create: async () => true,
        }),
      });
      const result = await logic.bindRoleToPredefinedRole(
        roleId(),
        predefinedRoleId(),
        communityId(),
      );
      expect(result.ok).to.be.true;
      expect(result.code).to.equal(LogicErrorReason.PredefinedRole.BOUND);
    });
  });

  describe("getAllPredefinedRoles()", () => {
    it("PredefinedRoleRepository.findAll の結果が返ること", async () => {
      const expected = [
        { id: predefinedRoleId(), name: new PredefinedRoleName("Admin") },
      ];
      setupContainer({
        predefinedRoleRepo: createStubPredefinedRoleRepository({
          findAll: async () => expected,
        }),
      });
      const result = await logic.getAllPredefinedRoles();
      expect(result).to.deep.equal(expected);
    });
  });

  describe("getPredefinedRoleById()", () => {
    it("存在するとき DTO を返すこと", async () => {
      const expected = {
        id: predefinedRoleId(),
        name: new PredefinedRoleName("Admin"),
      };
      setupContainer({
        predefinedRoleRepo: createStubPredefinedRoleRepository({
          findById: async () => expected,
        }),
      });
      const result = await logic.getPredefinedRoleById(predefinedRoleId());
      expect(result).to.deep.equal(expected);
    });

    it("存在しないとき undefined を返すこと", async () => {
      setupContainer({
        predefinedRoleRepo: createStubPredefinedRoleRepository({
          findById: async () => undefined,
        }),
      });
      const result = await logic.getPredefinedRoleById(predefinedRoleId());
      expect(result).to.be.undefined;
    });
  });

  describe("getRolePredefinedRoleByRoleId()", () => {
    it("存在するとき RolePredefinedRoleDto を返すこと", async () => {
      const expected = {
        roleId: roleId(),
        predefinedRoleId: predefinedRoleId(),
        communityId: new RolePredefinedRoleCommunityId(1),
      };
      setupContainer({
        rolePredefinedRoleRepo: createStubRolePredefinedRoleRepository({
          findByRoleId: async () => expected,
        }),
      });
      const result = await logic.getRolePredefinedRoleByRoleId(
        roleId(),
        communityId(),
      );
      expect(result).to.deep.equal(expected);
    });

    it("存在しないとき undefined を返すこと", async () => {
      setupContainer({
        rolePredefinedRoleRepo: createStubRolePredefinedRoleRepository({
          findByRoleId: async () => undefined,
        }),
      });
      const result = await logic.getRolePredefinedRoleByRoleId(
        roleId(),
        communityId(),
      );
      expect(result).to.be.undefined;
    });
  });
});
