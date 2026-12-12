import type { CommunityDto } from "@mtg-card-stock/core/entities/dto";
import {
  CommunityClientId,
  CommunityClientType,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { CommunityRepositoryImpl } from "../../src/repository/implement/CommunityRepositoryImpl.ts";
import type { ICommunityRepository } from "../../src/repository/interfaces/ICommunityRepository.ts";
import {
  getDb,
  setupDatabase,
  teardownDatabase,
  truncateTables,
} from "./setup.ts";

describe("CommunityRepository (integration)", () => {
  // testcontainers の起動に時間がかかる

  let repo: ICommunityRepository;

  beforeAll(async () => {
    await setupDatabase();
    const c = new Container();
    c.bind(RepoTypes.DatabaseConnector).toConstantValue(getDb());
    c.bind<ICommunityRepository>(RepoTypes.CommunityRepository).to(
      CommunityRepositoryImpl,
    );
    repo = c.get<ICommunityRepository>(RepoTypes.CommunityRepository);
  });

  afterAll(async () => {
    await teardownDatabase();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  // ----------------------------------------------------------------
  // create
  // ----------------------------------------------------------------
  describe("create", () => {
    it("レコードを INSERT し CommunityId を返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(12345)),
      };
      const id = await repo.create(dto);
      expect(id).to.be.instanceOf(CommunityId);
      expect(id.getValue()).to.be.a("number");
      expect(id.getValue()).to.be.greaterThan(0);
    });
  });

  // ----------------------------------------------------------------
  // getId
  // ----------------------------------------------------------------
  describe("getId", () => {
    it("存在するレコードの ID を返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(99999)),
      };
      const createdId = await repo.create(dto);
      const foundId = await repo.getId(dto);
      expect(foundId).to.not.be.undefined;
      expect(foundId?.getValue()).to.equal(createdId.getValue());
    });

    it("存在しないレコードは undefined を返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(77777)),
      };
      const result = await repo.getId(dto);
      expect(result).to.be.undefined;
    });
  });

  // ----------------------------------------------------------------
  // delete (soft delete)
  // ----------------------------------------------------------------
  describe("delete", () => {
    it("ソフトデリート後は getId で見つからなくなる", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(55555)),
      };
      await repo.create(dto);

      const deleteResult = await repo.delete(dto);
      expect(deleteResult).to.be.true;

      // ソフトデリート後、getId は undefined
      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });

    it("存在しないレコードの削除は false を返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(11111)),
      };
      const result = await repo.delete(dto);
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // updateBatchStatus
  // ----------------------------------------------------------------
  describe("updateBatchStatus", () => {
    it("batchStatus を更新して true を返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(33333)),
      };
      const id = await repo.create(dto);

      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.true;
    });

    it("既に Done のレコードは false を返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(44444)),
      };
      const id = await repo.create(dto);

      // 1回目は成功
      await repo.updateBatchStatus(id);
      // 2回目は既に Done なので false
      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // findByBatchStatusAndDeletedAt
  // ----------------------------------------------------------------
  describe("findByBatchStatusAndDeletedAt", () => {
    it("batchStatus=Yet かつ deletedAt≠null のレコードを返す", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(66666)),
      };
      await repo.create(dto);
      await repo.delete(dto); // deletedAt がセットされる

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(1);
      expect(ids[0]).to.be.instanceOf(CommunityId);
    });

    it("ソフトデリートされていないレコードは返さない", async () => {
      const dto: CommunityDto = {
        clientType: new CommunityClientType(1),
        clientId: new CommunityClientId(BigInt(88888)),
      };
      await repo.create(dto);

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(0);
    });
  });
});
