import type {
  DeletedRoleTargetDto,
  RoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  RoleClientId,
  RoleCommunityId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";

export interface IRoleLogic {
  bulkCreate(data: RoleDto[]): Promise<void>;
  deleteByCommunityId(communityId: RoleCommunityId): Promise<boolean>;
  deleteByCommunityIdAndClientId(
    communityId: RoleCommunityId,
    clientId: RoleClientId,
  ): Promise<boolean>;
  getId(data: RoleDto): Promise<RoleId | undefined>;
  getIdByCommunityIdAndClientId(
    communityId: RoleCommunityId,
    clientId: RoleClientId,
  ): Promise<RoleId | undefined>;
  getClientIdById(id: RoleId): Promise<RoleClientId | undefined>;
  deleteNotBelongByCommunityIdAndClientIds(
    communityId: RoleCommunityId,
    clientIds: RoleClientId[],
  ): Promise<boolean>;
  findByBatchStatusAndDeletedAt(limit: number): Promise<RoleId[]>;
  findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedRoleTargetDto[]>;
  updateBatchStatus(id: RoleId): Promise<boolean>;
}
