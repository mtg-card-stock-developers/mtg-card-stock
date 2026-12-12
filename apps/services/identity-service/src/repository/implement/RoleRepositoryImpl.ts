import type {
  DeletedRoleTargetDto,
  RoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type { RoleCommunityId } from "@mtg-card-stock/core/entities/vo";
import {
  RoleBatchStatus,
  RoleClientId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, isNotNull, isNull, notInArray } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IRoleRepository } from "../interfaces/IRoleRepository.ts";
import { roles } from "./schema.ts";

@injectable()
export class RoleRepositoryImpl implements IRoleRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async bulkCreate(data: RoleDto[]): Promise<void> {
    const now = new Date();
    await this.activeDb
      .insert(roles)
      .values(
        data.map((d) => ({
          clientType: d.clientType.getValue(),
          clientId: d.clientId.getValue(),
          communityId: d.communityId.getValue(),
          batchStatus: RoleBatchStatus.Yet.getValue(),
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onDuplicateKeyUpdate({
        set: {
          batchStatus: RoleBatchStatus.Yet.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
  }

  async deleteByCommunityId(communityId: RoleCommunityId): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(roles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(roles.communityId, communityId.getValue()),
          isNull(roles.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByCommunityIdAndClientId(
    communityId: RoleCommunityId,
    clientId: RoleClientId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(roles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(roles.clientId, clientId.getValue()),
          eq(roles.communityId, communityId.getValue()),
          isNull(roles.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: RoleCommunityId,
    clientIds: RoleClientId[],
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(roles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(roles.communityId, communityId.getValue()),
          notInArray(
            roles.clientId,
            clientIds.map((c) => c.getValue()),
          ),
          isNull(roles.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async getId(data: RoleDto): Promise<RoleId | undefined> {
    const rows = await this.activeDb
      .select({ id: roles.id })
      .from(roles)
      .where(
        and(
          eq(roles.clientType, data.clientType.getValue()),
          eq(roles.clientId, data.clientId.getValue()),
          eq(roles.communityId, data.communityId.getValue()),
          isNull(roles.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new RoleId(rows[0].id) : undefined;
  }

  async getIdByCommunityIdAndClientId(
    communityId: RoleCommunityId,
    clientId: RoleClientId,
  ): Promise<RoleId | undefined> {
    const rows = await this.activeDb
      .select({ id: roles.id })
      .from(roles)
      .where(
        and(
          eq(roles.communityId, communityId.getValue()),
          eq(roles.clientId, clientId.getValue()),
          isNull(roles.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new RoleId(rows[0].id) : undefined;
  }

  async getClientIdById(id: RoleId): Promise<RoleClientId | undefined> {
    const rows = await this.activeDb
      .select({ clientId: roles.clientId })
      .from(roles)
      .where(and(eq(roles.id, id.getValue()), isNull(roles.deletedAt)))
      .limit(1);
    return rows.length > 0 ? new RoleClientId(rows[0].clientId) : undefined;
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<RoleId[]> {
    const rows = await this.activeDb
      .select({ id: roles.id })
      .from(roles)
      .where(
        and(
          eq(roles.batchStatus, RoleBatchStatus.Yet.getValue()),
          isNotNull(roles.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => new RoleId(r.id));
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedRoleTargetDto[]> {
    const rows = await this.activeDb
      .select({ id: roles.id, clientId: roles.clientId })
      .from(roles)
      .where(
        and(
          eq(roles.batchStatus, RoleBatchStatus.Yet.getValue()),
          isNotNull(roles.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => ({
      id: new RoleId(r.id),
      clientId: new RoleClientId(r.clientId),
    }));
  }

  async updateBatchStatus(id: RoleId): Promise<boolean> {
    const result = await this.activeDb
      .update(roles)
      .set({ batchStatus: RoleBatchStatus.Done.getValue() })
      .where(
        and(
          eq(roles.id, id.getValue()),
          eq(roles.batchStatus, RoleBatchStatus.Yet.getValue()),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }
}
