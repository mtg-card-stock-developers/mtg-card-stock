import type { ChannelDto } from "@mtg-card-stock/core/entities/dto";
import {
  ChannelClientId,
  ChannelClientType,
  ChannelCommunityId,
  ChannelId,
  ChannelType,
} from "@mtg-card-stock/core/entities/vo";
import { RepositoryError, ValidationError } from "@mtg-card-stock/core/errors";
import { describe, expect, it } from "vitest";
import {
  CommonTypes,
  LogicTypes,
  RepoTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { ChannelLogic } from "../../src/logic/implement/ChannelLogic.ts";
import type { IChannelLogic } from "../../src/logic/interfaces/IChannelLogic.ts";
import {
  createMockLogger,
  createStubChannelRepository,
  createTestContainer,
} from "../testHelpers.ts";

function createLogic(repoOverrides: Record<string, unknown> = {}): {
  logic: IChannelLogic;
  logger: ReturnType<typeof createMockLogger>;
} {
  const logger = createMockLogger();
  const container = createTestContainer();
  container.rebind(CommonTypes.Logger).toConstantValue(logger);
  container
    .bind(RepoTypes.ChannelRepository)
    .toConstantValue(createStubChannelRepository(repoOverrides));
  container.bind(LogicTypes.ChannelLogic).to(ChannelLogic);
  const logic = container.get<IChannelLogic>(LogicTypes.ChannelLogic);
  return { logic, logger };
}

describe("ChannelLogic", () => {
  const dummyDto: ChannelDto = {
    clientType: new ChannelClientType(1),
    clientId: new ChannelClientId(BigInt(100)),
    channelType: new ChannelType(0),
    communityId: new ChannelCommunityId(1),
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
        expect((error as ValidationError).message).to.include("channels");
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
        new ChannelCommunityId(1),
        [new ChannelClientId(BigInt(100))],
      );
      expect(result).to.be.true;
    });

    it("異常系: 空配列は ValidationError", async () => {
      const { logic } = createLogic({
        deleteNotBelongByCommunityIdAndClientIds: async () => true,
      });
      try {
        await logic.deleteNotBelongByCommunityIdAndClientIds(
          new ChannelCommunityId(1),
          [],
        );
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(ValidationError);
        expect((error as ValidationError).message).to.include("clientIds");
      }
    });
  });

  describe("deleteByCommunityId", () => {
    it("正常系: true を返す", async () => {
      const { logic } = createLogic({
        deleteByCommunityId: async () => true,
      });
      const result = await logic.deleteByCommunityId(new ChannelCommunityId(1));
      expect(result).to.be.true;
    });
  });

  describe("getId", () => {
    it("正常系: ChannelId を返す", async () => {
      const expected = new ChannelId(10);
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
      const result = await logic.updateBatchStatus(new ChannelId(1));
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
        await logic.updateBatchStatus(new ChannelId(1));
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });
});
