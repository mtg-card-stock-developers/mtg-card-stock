import type {
  DeletedMessageTargetDto,
  MessageDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  MessageCommunityId,
  MessageUserId,
} from "@mtg-card-stock/core/entities/vo";
import {
  MessageBatchStatus,
  type MessageChannelId,
  MessageClientId,
  MessageId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, isNotNull, isNull, notInArray, sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IMessageRepository } from "../interfaces/IMessageRepository.ts";
import { messages } from "./schema.ts";

@injectable()
export class MessageRepositoryImpl implements IMessageRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async bulkCreate(data: MessageDto[]): Promise<void> {
    const now = new Date();
    await this.activeDb
      .insert(messages)
      .values(
        data.map((d) => ({
          clientType: d.clientType.getValue(),
          clientId: d.clientId.getValue(),
          communityId: d.communityId.getValue(),
          userId: d.userId.getValue(),
          channelId: d.channelId.getValue(),
          batchStatus: MessageBatchStatus.Yet.getValue(),
          createdAt: now,
          updatedAt: now,
        })),
      )
      .onDuplicateKeyUpdate({
        set: {
          batchStatus: MessageBatchStatus.Yet.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
  }

  async findOrCreate(data: MessageDto): Promise<MessageId> {
    // SELECT FOR UPDATE で行ロックを取得し、並行リクエストによる重複 INSERT を防止
    const existing = await this.activeDb
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.clientType, data.clientType.getValue()),
          eq(messages.clientId, data.clientId.getValue()),
          eq(messages.communityId, data.communityId.getValue()),
          isNull(messages.deletedAt),
        ),
      )
      .limit(1)
      .for("update");

    if (existing.length > 0) {
      return new MessageId(existing[0].id);
    }

    // 存在しなければ作成（論理削除済み行の復活にも対応）
    const now = new Date();
    const result = await this.activeDb
      .insert(messages)
      .values({
        clientType: data.clientType.getValue(),
        clientId: data.clientId.getValue(),
        communityId: data.communityId.getValue(),
        userId: data.userId.getValue(),
        channelId: data.channelId.getValue(),
        batchStatus: MessageBatchStatus.Yet.getValue(),
        createdAt: now,
        updatedAt: now,
      })
      .onDuplicateKeyUpdate({
        set: {
          id: sql`LAST_INSERT_ID(id)`,
          batchStatus: MessageBatchStatus.Yet.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
    return new MessageId(result[0].insertId);
  }

  async deleteByCommunityId(communityId: MessageCommunityId): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(messages)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(messages.communityId, communityId.getValue()),
          isNull(messages.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByCommunityIdAndClientId(
    communityId: MessageCommunityId,
    clientId: MessageClientId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(messages)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(messages.clientId, clientId.getValue()),
          eq(messages.communityId, communityId.getValue()),
          isNull(messages.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: MessageCommunityId,
    clientIds: MessageClientId[],
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(messages)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(messages.communityId, communityId.getValue()),
          notInArray(
            messages.clientId,
            clientIds.map((c) => c.getValue()),
          ),
          isNull(messages.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async getId(data: MessageDto): Promise<MessageId | undefined> {
    const rows = await this.activeDb
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.clientType, data.clientType.getValue()),
          eq(messages.clientId, data.clientId.getValue()),
          eq(messages.communityId, data.communityId.getValue()),
          isNull(messages.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new MessageId(rows[0].id) : undefined;
  }

  async getIdByCommunityIdAndClientId(
    communityId: MessageCommunityId,
    clientId: MessageClientId,
  ): Promise<MessageId | undefined> {
    const rows = await this.activeDb
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.clientId, clientId.getValue()),
          eq(messages.communityId, communityId.getValue()),
          isNull(messages.deletedAt),
        ),
      )
      .limit(1);
    return rows.length > 0 ? new MessageId(rows[0].id) : undefined;
  }

  async getClientIdById(id: MessageId): Promise<MessageClientId | undefined> {
    const rows = await this.activeDb
      .select({ clientId: messages.clientId })
      .from(messages)
      .where(and(eq(messages.id, id.getValue()), isNull(messages.deletedAt)))
      .limit(1);
    return rows.length > 0 ? new MessageClientId(rows[0].clientId) : undefined;
  }

  async deleteByUserIdAndReturnClientIds(
    userId: MessageUserId,
  ): Promise<MessageClientId[]> {
    // 先に clientId を取得
    const rows = await this.activeDb
      .select({ clientId: messages.clientId })
      .from(messages)
      .where(
        and(eq(messages.userId, userId.getValue()), isNull(messages.deletedAt)),
      )
      .for("update");

    const clientIds = rows.map((m) => new MessageClientId(m.clientId));

    // 論理削除
    const now = new Date();
    await this.activeDb
      .update(messages)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(eq(messages.userId, userId.getValue()), isNull(messages.deletedAt)),
      );

    return clientIds;
  }

  async deleteByChannelIdAndReturnClientIds(
    channelId: MessageChannelId,
  ): Promise<MessageClientId[]> {
    // 先に clientId を取得
    const rows = await this.activeDb
      .select({ clientId: messages.clientId })
      .from(messages)
      .where(
        and(
          eq(messages.channelId, channelId.getValue()),
          isNull(messages.deletedAt),
        ),
      )
      .for("update");

    const clientIds = rows.map((m) => new MessageClientId(m.clientId));

    // 論理削除
    const now = new Date();
    await this.activeDb
      .update(messages)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(messages.channelId, channelId.getValue()),
          isNull(messages.deletedAt),
        ),
      );

    return clientIds;
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<MessageId[]> {
    const rows = await this.activeDb
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.batchStatus, MessageBatchStatus.Yet.getValue()),
          isNotNull(messages.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => new MessageId(r.id));
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedMessageTargetDto[]> {
    const rows = await this.activeDb
      .select({ id: messages.id, clientId: messages.clientId })
      .from(messages)
      .where(
        and(
          eq(messages.batchStatus, MessageBatchStatus.Yet.getValue()),
          isNotNull(messages.deletedAt),
        ),
      )
      .limit(limit);
    return rows.map((r) => ({
      id: new MessageId(r.id),
      clientId: new MessageClientId(r.clientId),
    }));
  }

  async updateBatchStatus(id: MessageId): Promise<boolean> {
    const result = await this.activeDb
      .update(messages)
      .set({ batchStatus: MessageBatchStatus.Done.getValue() })
      .where(
        and(
          eq(messages.id, id.getValue()),
          eq(messages.batchStatus, MessageBatchStatus.Yet.getValue()),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }
}
