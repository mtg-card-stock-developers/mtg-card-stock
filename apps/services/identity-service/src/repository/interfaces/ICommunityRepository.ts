import type {
  CommunityDto,
  DeletedCommunityTargetDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  CommunityClientId,
  CommunityClientType,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";

export interface ICommunityRepository {
  create(data: CommunityDto): Promise<CommunityId>;
  delete(data: CommunityDto): Promise<boolean>;
  getId(data: CommunityDto): Promise<CommunityId | undefined>;
  findClientIdsNotIn(
    clientType: CommunityClientType,
    clientIds: CommunityClientId[],
  ): Promise<CommunityClientId[]>;
  findByBatchStatusAndDeletedAt(limit: number): Promise<CommunityId[]>;
  findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedCommunityTargetDto[]>;
  updateBatchStatus(id: CommunityId): Promise<boolean>;
}
