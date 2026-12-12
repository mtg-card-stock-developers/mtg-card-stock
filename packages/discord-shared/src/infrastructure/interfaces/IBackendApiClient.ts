import type { WaiwaiResultDto } from "@mtg-card-stock/core/entities/dto";

export interface ChannelEntry {
  clientType: number;
  clientId: bigint;
  communityId: number;
  channelType: number;
}

export interface RoleEntry {
  clientType: number;
  clientId: bigint;
  communityId: number;
  roleType: number;
}

export interface UserEntry {
  clientType: number;
  clientId: bigint;
  userType: number;
  communityId: number;
}

export interface PredefinedRoleBackend {
  id: string;
  name: string;
}

export interface CustomRoleBackend {
  id: string;
  community_id: string;
  name: string;
}

export interface CustomRoleCommandBackend {
  custom_role_id: string;
  command_category_type: number;
  command_type: number;
  is_allow: boolean;
}

export interface RoleCustomRoleBackend {
  role_id: string;
  custom_role_id: string;
  community_id: string;
}

export interface RolePredefinedRoleBackend {
  role_id: string;
  predefined_role_id: string;
  community_id: string;
}

export interface LogicResultBackend {
  ok: boolean;
  code: string;
  data: string;
}

export interface IBackendApiClient {
  waiwai(): Promise<WaiwaiResultDto>;

  getEnabledFeatures(guildId: string): Promise<string[]>;

  getAllBotFeatures(): Promise<
    { id: number; name: string; description: string }[]
  >;

  setFeatureToggle(
    communityId: number,
    featureName: string,
    isEnabled: boolean,
  ): Promise<boolean>;

  // Identity
  communityCreate(guildId: string): Promise<number>;
  communityGetId(guildId: string): Promise<number | undefined>;
  communityDelete(guildId: string): Promise<boolean>;
  channelBulkCreate(channels: ChannelEntry[]): Promise<boolean>;
  channelDeleteByCommunityId(communityId: number): Promise<boolean>;
  channelDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean>;
  roleBulkCreate(roles: RoleEntry[]): Promise<boolean>;
  roleDeleteByCommunityId(communityId: number): Promise<boolean>;
  roleDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean>;
  userBulkCreate(users: UserEntry[]): Promise<boolean>;
  userDeleteByCommunityId(communityId: number): Promise<boolean>;
  userDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean>;
  messageGetId(
    clientType: number,
    clientId: string,
    communityId: number,
    userId: string,
    channelId: string,
  ): Promise<string | null>;
  messageDeleteByCommunityId(communityId: number): Promise<boolean>;
  messageDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean>;

  // Auth
  checkCustomRolePermission(
    communityId: number,
    userRoleIds: number[],
    commandCategoryType: number,
    commandType: number,
  ): Promise<boolean>;
  checkPredefinedRolePermission(
    communityId: number,
    userRoleIds: number[],
    commandCategoryType: number,
    commandType: number,
  ): Promise<boolean>;

  // PredefinedRole
  getAllPredefinedRoles(): Promise<PredefinedRoleBackend[]>;
  getPredefinedRoleById(id: number): Promise<PredefinedRoleBackend | undefined>;
  bindRoleToPredefinedRole(
    roleId: number,
    predefinedRoleId: number,
    communityId: number,
  ): Promise<LogicResultBackend>;
  releaseRoleFromPredefinedRole(
    roleId: number,
    communityId: number,
  ): Promise<LogicResultBackend>;

  // CustomRole
  getAllCustomRoles(communityId: number): Promise<CustomRoleBackend[]>;
  getCustomRoleById(id: number): Promise<CustomRoleBackend | undefined>;
  createCustomRole(
    communityId: number,
    name: string,
  ): Promise<LogicResultBackend>;
  deleteCustomRole(
    communityId: number,
    id: number,
  ): Promise<LogicResultBackend>;
  getCommandPermissionsByCustomRoleId(
    communityId: number,
    customRoleId: number,
  ): Promise<CustomRoleCommandBackend[]>;
  updateCommandPermission(
    communityId: number,
    customRoleId: number,
    commandCategoryType: number,
    commandType: number,
    isAllow: boolean,
  ): Promise<LogicResultBackend>;
  bindRoleToCustomRole(
    communityId: number,
    roleId: number,
    customRoleId: number,
  ): Promise<LogicResultBackend>;
  releaseRoleFromCustomRole(
    communityId: number,
    roleId: number,
  ): Promise<LogicResultBackend>;

  // Role
  getRoleIdByCommunityIdAndClientId(
    communityId: number,
    clientId: bigint,
  ): Promise<number | undefined>;
  getRoleCustomRoleByRoleId(
    communityId: number,
    roleId: number,
  ): Promise<RoleCustomRoleBackend | undefined>;
  getRolePredefinedRoleByRoleId(
    communityId: number,
    roleId: number,
  ): Promise<RolePredefinedRoleBackend | undefined>;
}
