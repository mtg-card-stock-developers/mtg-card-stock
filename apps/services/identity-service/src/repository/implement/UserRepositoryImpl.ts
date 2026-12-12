import type {
  DeletedUserTargetDto,
  UserDto,
} from "@mtg-card-stock/core/entities/dto";
import type { UserCommunityId } from "@mtg-card-stock/core/entities/vo";
import {
  UserBatchStatus,
  UserClientId,
  UserId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, isNotNull, isNull, notInArray } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IUserRepository } from "../interfaces/IUserRepository.ts";
import { users } from "./schema.ts";

@injectable()
export class UserRepositoryImpl implements IUserRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async bulkCreate(data: UserDto[]): Promise<void> {
    const now = new Date();
    await this.activeDb
      .insert(users)
      .values(
        data.map((d) => ({
          clientType: d.clientType.getValue(),
          clientId: d.clientId.getValue(),
          userType: d.userType.getValue(),
          communityId: d.communityId.getValue(),
          batchStatus: UserBatchStatus.Yet.getValue(),
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onDuplicateKeyUpdate({
        set: {
          batchStatus: UserBatchStatus.Yet.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
  }

  async deleteByCommunityId(communityId: UserCommunityId): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(users)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(users.communityId, communityId.getValue()),
          isNull(users.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByCommunityIdAndClientId(
    communityId: UserCommunityId,
    clientId: UserClientId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(users)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(users.clientId, clientId.getValue()),
          eq(users.communityId, communityId.getValue()),
          isNull(users.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: UserCommunityId,
    clientIds: UserClientId[],
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(users)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(users.communityId, communityId.getValue()),
          notInArray(
            users.clientId,
            clientIds.map((c) => c.getValue()),
          ),
          isNull(users.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async getId(data: UserDto): Promise<UserId | undefined> {
    const rows = await this.activeDb
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.clientType, data.clientType.getValue()),
          eq(users.clientId, data.clientId.getValue()),
          eq(users.communityId, data.communityId.getValue()),
          isNull(users.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new UserId(rows[0].id) : undefined;
  }

  async getIdByCommunityIdAndClientId(
    communityId: UserCommunityId,
    clientId: UserClientId,
  ): Promise<UserId | undefined> {
    const rows = await this.activeDb
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.communityId, communityId.getValue()),
          eq(users.clientId, clientId.getValue()),
          isNull(users.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new UserId(rows[0].id) : undefined;
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<UserId[]> {
    const rows = await this.activeDb
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.batchStatus, UserBatchStatus.Yet.getValue()),
          isNotNull(users.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => new UserId(r.id));
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedUserTargetDto[]> {
    const rows = await this.activeDb
      .select({ id: users.id, clientId: users.clientId })
      .from(users)
      .where(
        and(
          eq(users.batchStatus, UserBatchStatus.Yet.getValue()),
          isNotNull(users.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => ({
      id: new UserId(r.id),
      clientId: new UserClientId(r.clientId),
    }));
  }

  async updateBatchStatus(id: UserId): Promise<boolean> {
    const result = await this.activeDb
      .update(users)
      .set({ batchStatus: UserBatchStatus.Done.getValue() })
      .where(
        and(
          eq(users.id, id.getValue()),
          eq(users.batchStatus, UserBatchStatus.Yet.getValue()),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }
}
