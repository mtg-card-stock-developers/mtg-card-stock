import type {
  ChannelDto,
  DeletedChannelTargetDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  ChannelClientId,
  ChannelCommunityId,
  ChannelId,
} from "@mtg-card-stock/core/entities/vo";

export interface IChannelRepository {
  bulkCreate(data: ChannelDto[]): Promise<void>;
  deleteByCommunityId(communityId: ChannelCommunityId): Promise<boolean>;
  deleteByCommunityIdAndClientId(
    communityId: ChannelCommunityId,
    clientId: ChannelClientId,
  ): Promise<boolean>;
  deleteNotBelongByCommunityIdAndClientIds(
    communityId: ChannelCommunityId,
    clientIds: ChannelClientId[],
  ): Promise<boolean>;
  getId(data: ChannelDto): Promise<ChannelId | undefined>;
  getIdByCommunityIdAndClientId(
    communityId: ChannelCommunityId,
    clientId: ChannelClientId,
  ): Promise<ChannelId | undefined>;
  getClientIdById(id: ChannelId): Promise<ChannelClientId | undefined>;
  findByBatchStatusAndDeletedAt(limit: number): Promise<ChannelId[]>;
  findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedChannelTargetDto[]>;
  updateBatchStatus(id: ChannelId): Promise<boolean>;
}
