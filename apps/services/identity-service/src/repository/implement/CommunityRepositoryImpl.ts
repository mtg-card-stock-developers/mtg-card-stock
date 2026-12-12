import type {
  CommunityDto,
  DeletedCommunityTargetDto,
} from "@mtg-card-stock/core/entities/dto";
import {
  CommunityBatchStatus,
  CommunityClientId,
  type CommunityClientType,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, isNotNull, isNull, notInArray, sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICommunityRepository } from "../interfaces/ICommunityRepository.ts";
import { communities } from "./schema.ts";

@injectable()
export class CommunityRepositoryImpl implements ICommunityRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async create(data: CommunityDto): Promise<CommunityId> {
    const now = new Date();
    const result = await this.activeDb
      .insert(communities)
      .values({
        clientType: data.clientType.getValue(),
        clientId: data.clientId.getValue(),
        batchStatus: CommunityBatchStatus.Yet.getValue(),
        createdAt: now,
        updatedAt: now,
      })
      .onDuplicateKeyUpdate({
        set: {
          id: sql`LAST_INSERT_ID(id)`,
          batchStatus: CommunityBatchStatus.Yet.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
    return new CommunityId(result[0].insertId);
  }

  async delete(data: CommunityDto): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(communities)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(communities.clientType, data.clientType.getValue()),
          eq(communities.clientId, data.clientId.getValue()),
          isNull(communities.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async getId(data: CommunityDto): Promise<CommunityId | undefined> {
    const rows = await this.activeDb
      .select({ id: communities.id })
      .from(communities)
      .where(
        and(
          eq(communities.clientType, data.clientType.getValue()),
          eq(communities.clientId, data.clientId.getValue()),
          isNull(communities.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new CommunityId(rows[0].id) : undefined;
  }

  async findClientIdsNotIn(
    clientType: CommunityClientType,
    clientIds: CommunityClientId[],
  ): Promise<CommunityClientId[]> {
    const rows = await this.activeDb
      .select({ clientId: communities.clientId })
      .from(communities)
      .where(
        and(
          eq(communities.clientType, clientType.getValue()),
          notInArray(
            communities.clientId,
            clientIds.map((c) => c.getValue()),
          ),
          isNull(communities.deletedAt),
        ),
      );
    return rows.map((r) => new CommunityClientId(r.clientId));
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<CommunityId[]> {
    const rows = await this.activeDb
      .select({ id: communities.id })
      .from(communities)
      .where(
        and(
          eq(communities.batchStatus, CommunityBatchStatus.Yet.getValue()),
          isNotNull(communities.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => new CommunityId(r.id));
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedCommunityTargetDto[]> {
    const rows = await this.activeDb
      .select({ id: communities.id, clientId: communities.clientId })
      .from(communities)
      .where(
        and(
          eq(communities.batchStatus, CommunityBatchStatus.Yet.getValue()),
          isNotNull(communities.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => ({
      id: new CommunityId(r.id),
      clientId: new CommunityClientId(r.clientId),
    }));
  }

  async updateBatchStatus(id: CommunityId): Promise<boolean> {
    const result = await this.activeDb
      .update(communities)
      .set({ batchStatus: CommunityBatchStatus.Done.getValue() })
      .where(
        and(
          eq(communities.id, id.getValue()),
          eq(communities.batchStatus, CommunityBatchStatus.Yet.getValue()),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }
}
