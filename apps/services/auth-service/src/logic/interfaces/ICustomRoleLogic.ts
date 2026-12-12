import type {
  CustomRoleCommandDto,
  CustomRoleDto,
  RoleCustomRoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  CommandCategoryType,
  CommandType,
  CommunityId,
  CustomRoleCommandIsAllow,
  CustomRoleId,
  CustomRoleName,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import type { LogicResult } from "@mtg-card-stock/core/errors";

export interface ICustomRoleLogic {
  getAllCustomRoles(communityId: CommunityId): Promise<CustomRoleDto[]>;
  getCustomRoleByName(
    communityId: CommunityId,
    name: CustomRoleName,
  ): Promise<CustomRoleDto | undefined>;
  getCommandPermissionsByCustomRoleId(
    communityId: CommunityId,
    customRoleId: CustomRoleId,
  ): Promise<CustomRoleCommandDto[]>;
  getCustomRoleById(
    customRoleId: CustomRoleId,
  ): Promise<CustomRoleDto | undefined>;
  getRoleCustomRoleByRoleId(
    roleId: RoleId,
    communityId: CommunityId,
  ): Promise<RoleCustomRoleDto | undefined>;
  createCustomRole(
    communityId: CommunityId,
    name: CustomRoleName,
  ): Promise<LogicResult>;
  deleteCustomRole(
    communityId: CommunityId,
    id: CustomRoleId,
  ): Promise<LogicResult>;
  bindRoleToCustomRole(
    communityId: CommunityId,
    roleId: RoleId,
    customRoleId: CustomRoleId,
  ): Promise<LogicResult>;
  releaseRoleFromCustomRole(
    communityId: CommunityId,
    roleId: RoleId,
  ): Promise<LogicResult>;
  updateCommandPermission(
    communityId: CommunityId,
    customRoleId: CustomRoleId,
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
    isAllow: CustomRoleCommandIsAllow,
  ): Promise<LogicResult>;
  checkUserCommandPermission(
    communityId: CommunityId,
    roleIds: RoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean>;
}
