import type {
  DeletedMessageTargetDto,
  MessageDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  MessageChannelId,
  MessageClientId,
  MessageCommunityId,
  MessageId,
  MessageUserId,
} from "@mtg-card-stock/core/entities/vo";

export interface IMessageRepository {
  bulkCreate(data: MessageDto[]): Promise<void>;
  findOrCreate(data: MessageDto): Promise<MessageId>;
  deleteByCommunityId(communityId: MessageCommunityId): Promise<boolean>;
  deleteByCommunityIdAndClientId(
    communityId: MessageCommunityId,
    clientId: MessageClientId,
  ): Promise<boolean>;
  deleteNotBelongByCommunityIdAndClientIds(
    communityId: MessageCommunityId,
    clientIds: MessageClientId[],
  ): Promise<boolean>;
  getId(data: MessageDto): Promise<MessageId | undefined>;
  getIdByCommunityIdAndClientId(
    communityId: MessageCommunityId,
    clientId: MessageClientId,
  ): Promise<MessageId | undefined>;
  getClientIdById(id: MessageId): Promise<MessageClientId | undefined>;
  deleteByUserIdAndReturnClientIds(
    userId: MessageUserId,
  ): Promise<MessageClientId[]>;
  deleteByChannelIdAndReturnClientIds(
    channelId: MessageChannelId,
  ): Promise<MessageClientId[]>;
  findByBatchStatusAndDeletedAt(limit: number): Promise<MessageId[]>;
  findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedMessageTargetDto[]>;
  updateBatchStatus(id: MessageId): Promise<boolean>;
}
