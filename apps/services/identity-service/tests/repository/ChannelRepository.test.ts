import type { ChannelDto } from "@mtg-card-stock/core/entities/dto";
import {
  ChannelClientId,
  ChannelClientType,
  ChannelCommunityId,
  ChannelId,
  ChannelType,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { ChannelRepositoryImpl } from "../../src/repository/implement/ChannelRepositoryImpl.ts";
import type { IChannelRepository } from "../../src/repository/interfaces/IChannelRepository.ts";
import {
  getDb,
  setupDatabase,
  teardownDatabase,
  truncateTables,
} from "./setup.ts";

describe("ChannelRepository (integration)", () => {
  let repo: IChannelRepository;

  beforeAll(async () => {
    await setupDatabase();
    const c = new Container();
    c.bind(RepoTypes.DatabaseConnector).toConstantValue(getDb());
    c.bind<IChannelRepository>(RepoTypes.ChannelRepository).to(
      ChannelRepositoryImpl,
    );
    repo = c.get<IChannelRepository>(RepoTypes.ChannelRepository);
  });

  afterAll(async () => {
    await teardownDatabase();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  // ----------------------------------------------------------------
  // bulkCreate
  // ----------------------------------------------------------------
  describe("bulkCreate", () => {
    it("複数レコードを INSERT して undefined を返す", async () => {
      const dtos: ChannelDto[] = [
        {
          clientType: new ChannelClientType(1),
          clientId: new ChannelClientId(BigInt(100)),
          channelType: new ChannelType(0),
          communityId: new ChannelCommunityId(1),
        },
        {
          clientType: new ChannelClientType(1),
          clientId: new ChannelClientId(BigInt(200)),
          channelType: new ChannelType(1),
          communityId: new ChannelCommunityId(1),
        },
      ];
      const result = await repo.bulkCreate(dtos);
      expect(result).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // getId
  // ----------------------------------------------------------------
  describe("getId", () => {
    it("存在するレコードの ID を返す", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(300)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(1),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);
      expect(id).to.not.be.undefined;
      expect(id).to.be.instanceOf(ChannelId);
      expect(id?.getValue()).to.be.greaterThan(0);
    });

    it("存在しないレコードは undefined を返す", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(999)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(1),
      };
      const result = await repo.getId(dto);
      expect(result).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // getIdByCommunityIdAndClientId
  // ----------------------------------------------------------------
  describe("getIdByCommunityIdAndClientId", () => {
    it("communityId と clientId でレコードを取得できる", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(400)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(2),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getIdByCommunityIdAndClientId(
        new ChannelCommunityId(2),
        new ChannelClientId(BigInt(400)),
      );
      expect(id).to.not.be.undefined;
      expect(id?.getValue()).to.be.greaterThan(0);
    });
  });

  // ----------------------------------------------------------------
  // deleteByCommunityId
  // ----------------------------------------------------------------
  describe("deleteByCommunityId", () => {
    it("ソフトデリート後は getId で見つからなくなる", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(500)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(3),
      };
      await repo.bulkCreate([dto]);

      const deleteResult = await repo.deleteByCommunityId(
        new ChannelCommunityId(3),
      );
      expect(deleteResult).to.be.true;

      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });

    it("存在しないレコードの削除は false を返す", async () => {
      const result = await repo.deleteByCommunityId(
        new ChannelCommunityId(999),
      );
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // updateBatchStatus
  // ----------------------------------------------------------------
  describe("updateBatchStatus", () => {
    it("batchStatus を更新して true を返す", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(600)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(4),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);

      if (!id) throw new Error("id is required");
      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.true;
    });

    it("既に Done のレコードは false を返す", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(700)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(5),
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
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(800)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(6),
      };
      await repo.bulkCreate([dto]);
      await repo.deleteByCommunityId(new ChannelCommunityId(6));

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(1);
      expect(ids[0]).to.be.instanceOf(ChannelId);
    });

    it("ソフトデリートされていないレコードは返さない", async () => {
      const dto: ChannelDto = {
        clientType: new ChannelClientType(1),
        clientId: new ChannelClientId(BigInt(900)),
        channelType: new ChannelType(0),
        communityId: new ChannelCommunityId(7),
      };
      await repo.bulkCreate([dto]);

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(0);
    });
  });
});
