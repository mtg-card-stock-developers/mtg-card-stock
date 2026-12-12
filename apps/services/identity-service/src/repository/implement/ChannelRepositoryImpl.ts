import type {
  ChannelDto,
  DeletedChannelTargetDto,
} from "@mtg-card-stock/core/entities/dto";
import {
  ChannelBatchStatus,
  ChannelClientId,
  type ChannelCommunityId,
  ChannelId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, isNotNull, isNull, notInArray } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IChannelRepository } from "../interfaces/IChannelRepository.ts";
import { channels } from "./schema.ts";

@injectable()
export class ChannelRepositoryImpl implements IChannelRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async bulkCreate(data: ChannelDto[]): Promise<void> {
    const now = new Date();
    await this.activeDb
      .insert(channels)
      .values(
        data.map((d) => ({
          clientType: d.clientType.getValue(),
          clientId: d.clientId.getValue(),
          channelType: d.channelType.getValue(),
          communityId: d.communityId.getValue(),
          batchStatus: ChannelBatchStatus.Yet.getValue(),
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onDuplicateKeyUpdate({
        set: {
          batchStatus: ChannelBatchStatus.Yet.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
  }

  async deleteByCommunityId(communityId: ChannelCommunityId): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(channels)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(channels.communityId, communityId.getValue()),
          isNull(channels.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByCommunityIdAndClientId(
    communityId: ChannelCommunityId,
    clientId: ChannelClientId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(channels)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(channels.clientId, clientId.getValue()),
          eq(channels.communityId, communityId.getValue()),
          isNull(channels.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: ChannelCommunityId,
    clientIds: ChannelClientId[],
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(channels)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(channels.communityId, communityId.getValue()),
          notInArray(
            channels.clientId,
            clientIds.map((c) => c.getValue()),
          ),
          isNull(channels.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async getId(data: ChannelDto): Promise<ChannelId | undefined> {
    const rows = await this.activeDb
      .select({ id: channels.id })
      .from(channels)
      .where(
        and(
          eq(channels.clientType, data.clientType.getValue()),
          eq(channels.clientId, data.clientId.getValue()),
          eq(channels.channelType, data.channelType.getValue()),
          eq(channels.communityId, data.communityId.getValue()),
          isNull(channels.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new ChannelId(rows[0].id) : undefined;
  }

  async getIdByCommunityIdAndClientId(
    communityId: ChannelCommunityId,
    clientId: ChannelClientId,
  ): Promise<ChannelId | undefined> {
    const rows = await this.activeDb
      .select({ id: channels.id })
      .from(channels)
      .where(
        and(
          eq(channels.communityId, communityId.getValue()),
          eq(channels.clientId, clientId.getValue()),
          isNull(channels.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new ChannelId(rows[0].id) : undefined;
  }

  async getClientIdById(id: ChannelId): Promise<ChannelClientId | undefined> {
    const rows = await this.activeDb
      .select({ clientId: channels.clientId })
      .from(channels)
      .where(and(eq(channels.id, id.getValue()), isNull(channels.deletedAt)))
      .limit(1);
    return rows.length > 0 ? new ChannelClientId(rows[0].clientId) : undefined;
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<ChannelId[]> {
    const rows = await this.activeDb
      .select({ id: channels.id })
      .from(channels)
      .where(
        and(
          eq(channels.batchStatus, ChannelBatchStatus.Yet.getValue()),
          isNotNull(channels.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => new ChannelId(r.id));
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedChannelTargetDto[]> {
    const rows = await this.activeDb
      .select({ id: channels.id, clientId: channels.clientId })
      .from(channels)
      .where(
        and(
          eq(channels.batchStatus, ChannelBatchStatus.Yet.getValue()),
          isNotNull(channels.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => ({
      id: new ChannelId(r.id),
      clientId: new ChannelClientId(r.clientId),
    }));
  }

  async updateBatchStatus(id: ChannelId): Promise<boolean> {
    const result = await this.activeDb
      .update(channels)
      .set({ batchStatus: ChannelBatchStatus.Done.getValue() })
      .where(
        and(
          eq(channels.id, id.getValue()),
          eq(channels.batchStatus, ChannelBatchStatus.Yet.getValue()),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }
}
