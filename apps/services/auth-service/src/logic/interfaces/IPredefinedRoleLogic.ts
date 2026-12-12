import type {
  PredefinedRoleDto,
  RolePredefinedRoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  CommandCategoryType,
  CommandType,
  CommunityId,
  PredefinedRoleId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import type { LogicResult } from "@mtg-card-stock/core/errors";

export interface IPredefinedRoleLogic {
  getAllPredefinedRoles(): Promise<PredefinedRoleDto[]>;
  getPredefinedRoleById(
    id: PredefinedRoleId,
  ): Promise<PredefinedRoleDto | undefined>;
  bindRoleToPredefinedRole(
    roleId: RoleId,
    predefinedRoleId: PredefinedRoleId,
    communityId: CommunityId,
  ): Promise<LogicResult>;
  releaseRoleFromPredefinedRole(
    roleId: RoleId,
    communityId: CommunityId,
  ): Promise<LogicResult>;
  checkUserCommandPermission(
    communityId: CommunityId,
    roleIds: RoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean>;
  getRolePredefinedRoleByRoleId(
    roleId: RoleId,
    communityId: CommunityId,
  ): Promise<RolePredefinedRoleDto | undefined>;
}
