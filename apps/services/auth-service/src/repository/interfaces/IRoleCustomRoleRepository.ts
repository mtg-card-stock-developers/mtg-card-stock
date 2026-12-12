import type { RoleCustomRoleDto } from "@mtg-card-stock/core/entities/dto";
import type {
  CustomRoleId,
  RoleCustomRoleCommunityId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";

export interface IRoleCustomRoleRepository {
  create(data: RoleCustomRoleDto): Promise<boolean>;
  deleteByRoleId(
    communityId: RoleCustomRoleCommunityId,
    roleId: RoleId,
  ): Promise<boolean>;
  deleteByCustomRoleId(
    communityId: RoleCustomRoleCommunityId,
    customRoleId: CustomRoleId,
  ): Promise<boolean>;
  findByRoleId(
    communityId: RoleCustomRoleCommunityId,
    roleId: RoleId,
  ): Promise<RoleCustomRoleDto | undefined>;
  /**
   * 複数の roleId を一括で CustomRole マッピングに変換する。
   * N+1 を避けるため inArray クエリで単一 SELECT を発行する。
   */
  findByRoleIds(
    communityId: RoleCustomRoleCommunityId,
    roleIds: RoleId[],
  ): Promise<RoleCustomRoleDto[]>;
}
