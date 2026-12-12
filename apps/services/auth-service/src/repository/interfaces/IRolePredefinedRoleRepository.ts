import type { RolePredefinedRoleDto } from "@mtg-card-stock/core/entities/dto";
import type {
  RoleId,
  RolePredefinedRoleCommunityId,
} from "@mtg-card-stock/core/entities/vo";

export interface IRolePredefinedRoleRepository {
  create(data: RolePredefinedRoleDto): Promise<boolean>;
  deleteByRoleId(
    communityId: RolePredefinedRoleCommunityId,
    roleId: RoleId,
  ): Promise<boolean>;
  findByRoleId(
    communityId: RolePredefinedRoleCommunityId,
    roleId: RoleId,
  ): Promise<RolePredefinedRoleDto | undefined>;
  /**
   * 複数の roleId を一括で PredefinedRole マッピングに変換する。
   * N+1 を避けるため inArray クエリで単一 SELECT を発行する。
   */
  findByRoleIds(
    communityId: RolePredefinedRoleCommunityId,
    roleIds: RoleId[],
  ): Promise<RolePredefinedRoleDto[]>;
}
