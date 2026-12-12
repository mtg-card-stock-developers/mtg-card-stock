import type { CommunityDto } from "@mtg-card-stock/core/entities/dto";
import {
  CommunityClientId,
  CommunityClientType,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import {
  AlreadyExistsError,
  RepositoryError,
} from "@mtg-card-stock/core/errors";
import { describe, expect, it } from "vitest";
import {
  CommonTypes,
  LogicTypes,
  RepoTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { CommunityLogic } from "../../src/logic/implement/CommunityLogic.ts";
import type { ICommunityLogic } from "../../src/logic/interfaces/ICommunityLogic.ts";
import {
  createMockLogger,
  createStubCommunityRepository,
  createTestContainer,
} from "../testHelpers.ts";

function createLogic(repoOverrides: Record<string, unknown> = {}): {
  logic: ICommunityLogic;
  logger: ReturnType<typeof createMockLogger>;
} {
  const logger = createMockLogger();
  const container = createTestContainer();
  container.rebind(CommonTypes.Logger).toConstantValue(logger);
  container
    .bind(RepoTypes.CommunityRepository)
    .toConstantValue(createStubCommunityRepository(repoOverrides));
  container.bind(LogicTypes.CommunityLogic).to(CommunityLogic);
  const logic = container.get<ICommunityLogic>(LogicTypes.CommunityLogic);
  return { logic, logger };
}

describe("CommunityLogic", () => {
  const dummyDto: CommunityDto = {
    clientType: new CommunityClientType(1),
    clientId: new CommunityClientId(BigInt(12345)),
  };

  describe("create", () => {
    it("正常系: リポジトリの戻り値をそのまま返す", async () => {
      const expected = new CommunityId(1);
      const { logic } = createLogic({
        getId: async () => undefined,
        create: async () => expected,
      });
      const result = await logic.create(dummyDto);
      expect(result).to.equal(expected);
    });

    it("異常系: 既に存在する場合は AlreadyExistsError をそのままスローする", async () => {
      const { logic, logger } = createLogic({
        getId: async () => new CommunityId(1),
      });
      await expect(logic.create(dummyDto)).rejects.toBeInstanceOf(
        AlreadyExistsError,
      );
      expect(logger.lastErrorArgs).to.be.null;
    });

    it("異常系: リポジトリが throw → RepositoryError に変換", async () => {
      const { logic } = createLogic({
        getId: async () => undefined,
        create: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.create(dummyDto);
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
        expect((error as RepositoryError).message).to.include(
          "CommunityLogic.create failed",
        );
      }
    });

    it("異常系: エラー時に logger.error が呼ばれる", async () => {
      const { logic, logger } = createLogic({
        getId: async () => undefined,
        create: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.create(dummyDto);
      } catch {
        /* expected */
      }
      expect(logger.lastErrorArgs).to.not.be.null;
    });
  });

  describe("delete", () => {
    it("正常系: true を返す", async () => {
      const { logic } = createLogic({
        delete: async () => true,
      });
      const result = await logic.delete(dummyDto);
      expect(result).to.be.true;
    });

    it("異常系: RepositoryError に変換", async () => {
      const { logic } = createLogic({
        delete: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.delete(dummyDto);
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });

  describe("getId", () => {
    it("正常系: CommunityId を返す", async () => {
      const expected = new CommunityId(42);
      const { logic } = createLogic({
        getId: async () => expected,
      });
      const result = await logic.getId(dummyDto);
      expect(result).to.equal(expected);
    });

    it("正常系: 見つからない場合 undefined を返す", async () => {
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
      const result = await logic.updateBatchStatus(new CommunityId(1));
      expect(result).to.be.true;
    });

    it("異常系: RepositoryError に変換", async () => {
      const repoErr = new Error("DB error");
      const { logic } = createLogic({
        updateBatchStatus: async () => {
          throw repoErr;
        },
      });
      try {
        await logic.updateBatchStatus(new CommunityId(1));
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });
});
