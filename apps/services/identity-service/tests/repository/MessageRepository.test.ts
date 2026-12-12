import type {
  CommunityDto,
  MessageDto,
} from "@mtg-card-stock/core/entities/dto";
import {
  CommunityClientId,
  CommunityClientType,
  MessageChannelId,
  MessageClientId,
  MessageClientType,
  MessageCommunityId,
  MessageId,
  MessageUserId,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { CommunityRepositoryImpl } from "../../src/repository/implement/CommunityRepositoryImpl.ts";
import { MessageRepositoryImpl } from "../../src/repository/implement/MessageRepositoryImpl.ts";
import type { ICommunityRepository } from "../../src/repository/interfaces/ICommunityRepository.ts";
import type { IMessageRepository } from "../../src/repository/interfaces/IMessageRepository.ts";
import {
  getDb,
  setupDatabase,
  teardownDatabase,
  truncateTables,
} from "./setup.ts";

describe("MessageRepository (integration)", () => {
  let repo: IMessageRepository;
  let communityRepo: ICommunityRepository;

  beforeAll(async () => {
    await setupDatabase();
    const c = new Container();
    c.bind(RepoTypes.DatabaseConnector).toConstantValue(getDb());
    c.bind<IMessageRepository>(RepoTypes.MessageRepository).to(
      MessageRepositoryImpl,
    );
    c.bind<ICommunityRepository>(RepoTypes.CommunityRepository).to(
      CommunityRepositoryImpl,
    );
    repo = c.get<IMessageRepository>(RepoTypes.MessageRepository);
    communityRepo = c.get<ICommunityRepository>(RepoTypes.CommunityRepository);
  });

  afterAll(async () => {
    await teardownDatabase();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  // ----------------------------------------------------------------
  // Helper: テスト用 Community を作成し communityId を返す
  // ----------------------------------------------------------------
  async function createCommunity(): Promise<number> {
    const communityDto: CommunityDto = {
      clientType: new CommunityClientType(1),
      clientId: new CommunityClientId(BigInt(Date.now())),
    };
    const id = await communityRepo.create(communityDto);
    return id.getValue();
  }

  // ----------------------------------------------------------------
  // bulkCreate
  // ----------------------------------------------------------------
  describe("bulkCreate", () => {
    it("複数レコードを INSERT して undefined を返す", async () => {
      const communityId = await createCommunity();
      const dtos: MessageDto[] = [
        {
          clientType: new MessageClientType(1),
          clientId: new MessageClientId(BigInt(100)),
          communityId: new MessageCommunityId(communityId),
          userId: new MessageUserId(1),
          channelId: new MessageChannelId(1),
        },
        {
          clientType: new MessageClientType(1),
          clientId: new MessageClientId(BigInt(200)),
          communityId: new MessageCommunityId(communityId),
          userId: new MessageUserId(1),
          channelId: new MessageChannelId(1),
        },
      ];
      const result = await repo.bulkCreate(dtos);
      expect(result).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // findOrCreate
  // ----------------------------------------------------------------
  describe("findOrCreate", () => {
    it("新規レコードを作成して MessageId を返す", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(300)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      const id = await repo.findOrCreate(dto);
      expect(id).to.be.instanceOf(MessageId);
      expect(id.getValue()).to.be.greaterThan(0);
    });

    it("既存レコードがあれば同じ ID を返す（冪等性）", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(400)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      const id1 = await repo.findOrCreate(dto);
      const id2 = await repo.findOrCreate(dto);
      expect(id1.getValue()).to.equal(id2.getValue());
    });
  });

  // ----------------------------------------------------------------
  // getId
  // ----------------------------------------------------------------
  describe("getId", () => {
    it("存在するレコードの ID を返す", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(500)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);
      expect(id).to.not.be.undefined;
      expect(id).to.be.instanceOf(MessageId);
    });

    it("存在しないレコードは undefined を返す", async () => {
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(999)),
        communityId: new MessageCommunityId(999),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      const result = await repo.getId(dto);
      expect(result).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // deleteByCommunityId
  // ----------------------------------------------------------------
  describe("deleteByCommunityId", () => {
    it("ソフトデリート後は getId で見つからなくなる", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(600)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);

      const deleteResult = await repo.deleteByCommunityId(
        new MessageCommunityId(communityId),
      );
      expect(deleteResult).to.be.true;

      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });

    it("存在しないレコードの削除は false を返す", async () => {
      const result = await repo.deleteByCommunityId(
        new MessageCommunityId(999),
      );
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // deleteByUserIdAndReturnClientIds
  // ----------------------------------------------------------------
  describe("deleteByUserIdAndReturnClientIds", () => {
    it("該当ユーザーのメッセージを削除し clientId 一覧を返す", async () => {
      const communityId = await createCommunity();
      const userId = 42;
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(700)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(userId),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);

      const clientIds = await repo.deleteByUserIdAndReturnClientIds(
        new MessageUserId(userId),
      );
      expect(clientIds).to.have.length(1);

      // 削除後 getId は undefined
      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // deleteByChannelIdAndReturnClientIds
  // ----------------------------------------------------------------
  describe("deleteByChannelIdAndReturnClientIds", () => {
    it("該当チャンネルのメッセージを削除し clientId 一覧を返す", async () => {
      const communityId = await createCommunity();
      const channelId = 77;
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(800)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(channelId),
      };
      await repo.bulkCreate([dto]);

      const clientIds = await repo.deleteByChannelIdAndReturnClientIds(
        new MessageChannelId(channelId),
      );
      expect(clientIds).to.have.length(1);

      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // updateBatchStatus
  // ----------------------------------------------------------------
  describe("updateBatchStatus", () => {
    it("batchStatus を更新して true を返す", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(900)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);

      if (!id) throw new Error("id is required");
      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.true;
    });

    it("既に Done のレコードは false を返す", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(1000)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);

      if (!id) throw new Error("id is required");
      await repo.updateBatchStatus(id);
      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // findByBatchStatusAndDeletedAt
  // ----------------------------------------------------------------
  describe("findByBatchStatusAndDeletedAt", () => {
    it("batchStatus=Yet かつ deletedAt≠null のレコードを返す", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(1100)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);
      await repo.deleteByCommunityId(new MessageCommunityId(communityId));

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(1);
      expect(ids[0]).to.be.instanceOf(MessageId);
    });

    it("ソフトデリートされていないレコードは返さない", async () => {
      const communityId = await createCommunity();
      const dto: MessageDto = {
        clientType: new MessageClientType(1),
        clientId: new MessageClientId(BigInt(1200)),
        communityId: new MessageCommunityId(communityId),
        userId: new MessageUserId(1),
        channelId: new MessageChannelId(1),
      };
      await repo.bulkCreate([dto]);

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(0);
    });
  });
});
