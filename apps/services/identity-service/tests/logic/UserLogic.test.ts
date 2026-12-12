import type { UserDto } from "@mtg-card-stock/core/entities/dto";
import {
  UserClientId,
  UserClientType,
  UserCommunityId,
  UserId,
  UserType,
} from "@mtg-card-stock/core/entities/vo";
import { RepositoryError, ValidationError } from "@mtg-card-stock/core/errors";
import { describe, expect, it } from "vitest";
import {
  CommonTypes,
  LogicTypes,
  RepoTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { UserLogic } from "../../src/logic/implement/UserLogic.ts";
import type { IUserLogic } from "../../src/logic/interfaces/IUserLogic.ts";
import {
  createMockLogger,
  createStubUserRepository,
  createTestContainer,
} from "../testHelpers.ts";

function createLogic(repoOverrides: Record<string, unknown> = {}): {
  logic: IUserLogic;
  logger: ReturnType<typeof createMockLogger>;
} {
  const logger = createMockLogger();
  const container = createTestContainer();
  container.rebind(CommonTypes.Logger).toConstantValue(logger);
  container
    .bind(RepoTypes.UserRepository)
    .toConstantValue(createStubUserRepository(repoOverrides));
  container.bind(LogicTypes.UserLogic).to(UserLogic);
  const logic = container.get<IUserLogic>(LogicTypes.UserLogic);
  return { logic, logger };
}

describe("UserLogic", () => {
  const dummyDto: UserDto = {
    clientType: new UserClientType(1),
    clientId: new UserClientId(BigInt(300)),
    userType: new UserType(0),
    communityId: new UserCommunityId(1),
  };

  describe("bulkCreate", () => {
    it("正常系: 例外なく完了する", async () => {
      const { logic } = createLogic({
        getId: async () => undefined,
        bulkCreate: async () => {},
      });
      await logic.bulkCreate([dummyDto]);
    });

    it("異常系: RepositoryError に変換", async () => {
      const { logic } = createLogic({
        getId: async () => undefined,
        bulkCreate: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.bulkCreate([dummyDto]);
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });

    it("異常系: エラー時に logger.error が呼ばれる", async () => {
      const { logic, logger } = createLogic({
        getId: async () => undefined,
        bulkCreate: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.bulkCreate([dummyDto]);
      } catch {
        /* expected */
      }
      expect(logger.lastErrorArgs).to.not.be.null;
    });

    it("異常系: 空配列は ValidationError", async () => {
      const { logic } = createLogic({
        getId: async () => undefined,
        bulkCreate: async () => {},
      });
      try {
        await logic.bulkCreate([]);
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(ValidationError);
        expect((error as ValidationError).message).to.include("users");
      }
    });

    it("異常系: バッチ内重複は ValidationError", async () => {
      const { logic } = createLogic({
        getId: async () => undefined,
        bulkCreate: async () => {},
      });
      try {
        await logic.bulkCreate([dummyDto, dummyDto]);
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(ValidationError);
        expect((error as ValidationError).message).to.include("duplicate");
      }
    });
  });

  describe("deleteNotBelongByCommunityIdAndClientIds", () => {
    it("正常系: true を返す", async () => {
      const { logic } = createLogic({
        deleteNotBelongByCommunityIdAndClientIds: async () => true,
      });
      const result = await logic.deleteNotBelongByCommunityIdAndClientIds(
        new UserCommunityId(1),
        [new UserClientId(BigInt(300))],
      );
      expect(result).to.be.true;
    });

    it("異常系: 空配列は ValidationError", async () => {
      const { logic } = createLogic({
        deleteNotBelongByCommunityIdAndClientIds: async () => true,
      });
      try {
        await logic.deleteNotBelongByCommunityIdAndClientIds(
          new UserCommunityId(1),
          [],
        );
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(ValidationError);
        expect((error as ValidationError).message).to.include("clientIds");
      }
    });
  });

  describe("getId", () => {
    it("正常系: UserId を返す", async () => {
      const expected = new UserId(7);
      const { logic } = createLogic({
        getId: async () => expected,
      });
      const result = await logic.getId(dummyDto);
      expect(result).to.equal(expected);
    });

    it("正常系: undefined を返す", async () => {
      const { logic } = createLogic({
        getId: async () => undefined,
      });
      const result = await logic.getId(dummyDto);
      expect(result).to.be.undefined;
    });
  });

  describe("updateBatchStatus", () => {
    it("正常系: true を返す", async () => {
      const { logic } = createLogic({
        updateBatchStatus: async () => true,
      });
      const result = await logic.updateBatchStatus(new UserId(1));
      expect(result).to.be.true;
    });

    it("異常系: RepositoryError に変換", async () => {
      const { logic } = createLogic({
        updateBatchStatus: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.updateBatchStatus(new UserId(1));
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });
});
