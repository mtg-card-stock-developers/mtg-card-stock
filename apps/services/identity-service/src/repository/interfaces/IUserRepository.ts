import type {
  DeletedUserTargetDto,
  UserDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  UserClientId,
  UserCommunityId,
  UserId,
} from "@mtg-card-stock/core/entities/vo";

export interface IUserRepository {
  bulkCreate(data: UserDto[]): Promise<void>;
  deleteByCommunityId(communityId: UserCommunityId): Promise<boolean>;
  deleteByCommunityIdAndClientId(
    communityId: UserCommunityId,
    clientId: UserClientId,
  ): Promise<boolean>;
  deleteNotBelongByCommunityIdAndClientIds(
    communityId: UserCommunityId,
    clientIds: UserClientId[],
  ): Promise<boolean>;
  getId(data: UserDto): Promise<UserId | undefined>;
  getIdByCommunityIdAndClientId(
    communityId: UserCommunityId,
    clientId: UserClientId,
  ): Promise<UserId | undefined>;
  findByBatchStatusAndDeletedAt(limit: number): Promise<UserId[]>;
  findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedUserTargetDto[]>;
  updateBatchStatus(id: UserId): Promise<boolean>;
}
