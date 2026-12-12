import type { UserDto } from "@mtg-card-stock/core/entities/dto";
import {
  UserClientId,
  UserClientType,
  UserCommunityId,
  UserId,
  UserType,
} from "@mtg-card-stock/core/entities/vo";
import { Container } from "inversify";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { UserRepositoryImpl } from "../../src/repository/implement/UserRepositoryImpl.ts";
import type { IUserRepository } from "../../src/repository/interfaces/IUserRepository.ts";
import {
  getDb,
  setupDatabase,
  teardownDatabase,
  truncateTables,
} from "./setup.ts";

describe("UserRepository (integration)", () => {
  let repo: IUserRepository;

  beforeAll(async () => {
    await setupDatabase();
    const c = new Container();
    c.bind(RepoTypes.DatabaseConnector).toConstantValue(getDb());
    c.bind<IUserRepository>(RepoTypes.UserRepository).to(UserRepositoryImpl);
    repo = c.get<IUserRepository>(RepoTypes.UserRepository);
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
    it("複数レコードを INSERT して例外が起きない", async () => {
      const dtos: UserDto[] = [
        {
          clientType: new UserClientType(1),
          clientId: new UserClientId(BigInt(100)),
          userType: new UserType(0),
          communityId: new UserCommunityId(1),
        },
        {
          clientType: new UserClientType(1),
          clientId: new UserClientId(BigInt(200)),
          userType: new UserType(0),
          communityId: new UserCommunityId(1),
        },
      ];
      await repo.bulkCreate(dtos);
    });
  });

  // ----------------------------------------------------------------
  // getId
  // ----------------------------------------------------------------
  describe("getId", () => {
    it("存在するレコードの ID を返す", async () => {
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(300)),
        userType: new UserType(0),
        communityId: new UserCommunityId(1),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);
      expect(id).to.not.be.undefined;
      expect(id).to.be.instanceOf(UserId);
      expect(id?.getValue()).to.be.greaterThan(0);
    });

    it("存在しないレコードは undefined を返す", async () => {
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(999)),
        userType: new UserType(0),
        communityId: new UserCommunityId(1),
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
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(400)),
        userType: new UserType(0),
        communityId: new UserCommunityId(2),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getIdByCommunityIdAndClientId(
        new UserCommunityId(2),
        new UserClientId(BigInt(400)),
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
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(500)),
        userType: new UserType(0),
        communityId: new UserCommunityId(3),
      };
      await repo.bulkCreate([dto]);

      const deleteResult = await repo.deleteByCommunityId(
        new UserCommunityId(3),
      );
      expect(deleteResult).to.be.true;

      const afterDelete = await repo.getId(dto);
      expect(afterDelete).to.be.undefined;
    });

    it("存在しないレコードの削除は false を返す", async () => {
      const result = await repo.deleteByCommunityId(new UserCommunityId(999));
      expect(result).to.be.false;
    });
  });

  // ----------------------------------------------------------------
  // updateBatchStatus
  // ----------------------------------------------------------------
  describe("updateBatchStatus", () => {
    it("batchStatus を更新して true を返す", async () => {
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(600)),
        userType: new UserType(0),
        communityId: new UserCommunityId(4),
      };
      await repo.bulkCreate([dto]);
      const id = await repo.getId(dto);

      if (!id) throw new Error("id is required");
      const result = await repo.updateBatchStatus(id);
      expect(result).to.be.true;
    });

    it("既に Done のレコードは false を返す", async () => {
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(700)),
        userType: new UserType(0),
        communityId: new UserCommunityId(5),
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
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(800)),
        userType: new UserType(0),
        communityId: new UserCommunityId(6),
      };
      await repo.bulkCreate([dto]);
      await repo.deleteByCommunityId(new UserCommunityId(6));

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(1);
      expect(ids[0]).to.be.instanceOf(UserId);
    });

    it("ソフトデリートされていないレコードは返さない", async () => {
      const dto: UserDto = {
        clientType: new UserClientType(1),
        clientId: new UserClientId(BigInt(900)),
        userType: new UserType(0),
        communityId: new UserCommunityId(7),
      };
      await repo.bulkCreate([dto]);

      const ids = await repo.findByBatchStatusAndDeletedAt(100);
      expect(ids).to.have.length(0);
    });
  });
});
