import type { RoleDto } from "@mtg-card-stock/core/entities/dto";
import {
  RoleClientId,
  RoleClientType,
  RoleCommunityId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { RoleRepositoryImpl } from "../../src/repository/implement/RoleRepositoryImpl.ts";
import type { IRoleRepository } from "../../src/repository/interfaces/IRoleRepository.ts";
import {
  getDb,
  setupDatabase,
  teardownDatabase,
  truncateTables,
} from "./setup.ts";

describe("RoleRepository (integration)", () => {
  let repo: IRoleRepository;

  beforeAll(async () => {
    await setupDatabase();
    const c = new Container();
    c.bind(RepoTypes.DatabaseConnector).toConstantValue(getDb());
    c.bind<IRoleRepository>(RepoTypes.RoleRepository).to(RoleRepositoryImpl);
    repo = c.get<IRoleRepository>(RepoTypes.RoleRepository);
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
      const dtos: RoleDto[] = [
        {
          clientType: new RoleClientType(1),
          clientId: new RoleClientId(BigInt(100)),
          communityId: new RoleCommunityId(1),
        },
        {
          clientType: new RoleClientType(1),
          clientId: new RoleClientId(BigInt(200)),
          communityId: new RoleCommunityId(1),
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
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(300)),
        communityId: new RoleCommunityId(1),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);
      expect(id).to.not.be.undefined;
      expect(id).to.be.instanceOf(RoleId);
      expect(id?.getValue()).to.be.greaterThan(0);
    });

    it("存在しないレコードは undefined を返す", async () => {
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(999)),
        communityId: new RoleCommunityId(1),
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
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(400)),
        communityId: new RoleCommunityId(2),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getIdByCommunityIdAndClientId(
        new RoleCommunityId(2),
        new RoleClientId(BigInt(400)),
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
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(500)),
        communityId: new RoleCommunityId(3),
      };
      await repo.bulkCreate([dto]);

      const deleteResult = await repo.deleteByCommunityId(
        new RoleCommunityId(3),
      );
      expect(deleteResult).to.be.true;

      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });

    it("存在しないレコードの削除は false を返す", async () => {
      const result = await repo.deleteByCommunityId(new RoleCommunityId(999));
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // updateBatchStatus
  // ----------------------------------------------------------------
  describe("updateBatchStatus", () => {
    it("batchStatus を更新して true を返す", async () => {
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(600)),
        communityId: new RoleCommunityId(4),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);

      if (!id) throw new Error("id is required");
      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.true;
    });

    it("既に Done のレコードは false を返す", async () => {
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(700)),
        communityId: new RoleCommunityId(5),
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
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(800)),
        communityId: new RoleCommunityId(6),
      };
      await repo.bulkCreate([dto]);
      await repo.deleteByCommunityId(new RoleCommunityId(6));

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(1);
      expect(ids[0]).to.be.instanceOf(RoleId);
    });

    it("ソフトデリートされていないレコードは返さない", async () => {
      const dto: RoleDto = {
        clientType: new RoleClientType(1),
        clientId: new RoleClientId(BigInt(900)),
        communityId: new RoleCommunityId(7),
      };
      await repo.bulkCreate([dto]);

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(0);
    });
  });
});
