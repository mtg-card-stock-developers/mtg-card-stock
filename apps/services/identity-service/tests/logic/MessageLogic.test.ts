import type { MessageDto } from "@mtg-card-stock/core/entities/dto";
import {
  MessageChannelId,
  MessageClientId,
  MessageClientType,
  MessageCommunityId,
  MessageId,
  MessageUserId,
} from "@mtg-card-stock/core/entities/vo";
import { RepositoryError, ValidationError } from "@mtg-card-stock/core/errors";
import { describe, expect, it } from "vitest";
import {
  CommonTypes,
  LogicTypes,
  RepoTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { MessageLogic } from "../../src/logic/implement/MessageLogic.ts";
import type { IMessageLogic } from "../../src/logic/interfaces/IMessageLogic.ts";
import {
  createMockLogger,
  createStubMessageRepository,
  createTestContainer,
} from "../testHelpers.ts";

function createLogic(repoOverrides: Record<string, unknown> = {}): {
  logic: IMessageLogic;
  logger: ReturnType<typeof createMockLogger>;
} {
  const logger = createMockLogger();
  const container = createTestContainer();
  container.rebind(CommonTypes.Logger).toConstantValue(logger);
  container
    .bind(RepoTypes.MessageRepository)
    .toConstantValue(createStubMessageRepository(repoOverrides));
  container.bind(LogicTypes.MessageLogic).to(MessageLogic);
  const logic = container.get<IMessageLogic>(LogicTypes.MessageLogic);
  return { logic, logger };
}

describe("MessageLogic", () => {
  const dummyDto: MessageDto = {
    clientType: new MessageClientType(1),
    clientId: new MessageClientId(BigInt(400)),
    communityId: new MessageCommunityId(1),
    userId: new MessageUserId(1),
    channelId: new MessageChannelId(1),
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
        expect((error as ValidationError).message).to.include("messages");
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
        new MessageCommunityId(1),
        [new MessageClientId(BigInt(400))],
      );
      expect(result).to.be.true;
    });

    it("異常系: 空配列は ValidationError", async () => {
      const { logic } = createLogic({
        deleteNotBelongByCommunityIdAndClientIds: async () => true,
      });
      try {
        await logic.deleteNotBelongByCommunityIdAndClientIds(
          new MessageCommunityId(1),
          [],
        );
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(ValidationError);
        expect((error as ValidationError).message).to.include("clientIds");
      }
    });
  });

  describe("findOrCreate", () => {
    it("正常系: MessageId を返す", async () => {
      const expected = new MessageId(10);
      const { logic } = createLogic({
        findOrCreate: async () => expected,
      });
      const result = await logic.findOrCreate(dummyDto);
      expect(result).to.equal(expected);
    });

    it("異常系: RepositoryError に変換", async () => {
      const { logic } = createLogic({
        findOrCreate: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.findOrCreate(dummyDto);
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });

  describe("deleteByUserIdAndReturnClientIds", () => {
    it("正常系: clientId 配列を返す", async () => {
      const expected = [
        new MessageClientId(BigInt(1)),
        new MessageClientId(BigInt(2)),
      ];
      const { logic } = createLogic({
        deleteByUserIdAndReturnClientIds: async () => expected,
      });
      const result = await logic.deleteByUserIdAndReturnClientIds(
        new MessageUserId(1),
      );
      expect(result).to.deep.equal(expected);
    });

    it("異常系: RepositoryError に変換", async () => {
      const { logic } = createLogic({
        deleteByUserIdAndReturnClientIds: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.deleteByUserIdAndReturnClientIds(new MessageUserId(1));
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });

  describe("deleteByChannelIdAndReturnClientIds", () => {
    it("正常系: clientId 配列を返す", async () => {
      const expected = [new MessageClientId(BigInt(3))];
      const { logic } = createLogic({
        deleteByChannelIdAndReturnClientIds: async () => expected,
      });
      const result = await logic.deleteByChannelIdAndReturnClientIds(
        new MessageChannelId(1),
      );
      expect(result).to.deep.equal(expected);
    });
  });

  describe("updateBatchStatus", () => {
    it("正常系: true を返す", async () => {
      const { logic } = createLogic({
        updateBatchStatus: async () => true,
      });
      const result = await logic.updateBatchStatus(new MessageId(1));
      expect(result).to.be.true;
    });

    it("異常系: RepositoryError に変換", async () => {
      const { logic } = createLogic({
        updateBatchStatus: async () => {
          throw new Error("DB error");
        },
      });
      try {
        await logic.updateBatchStatus(new MessageId(1));
        expect.fail("should have thrown");
      } catch (error) {
        expect(error).to.be.instanceOf(RepositoryError);
      }
    });
  });
});
