export interface PredefinedRole {
  id: string;
  name: string;
}

export interface CustomRole {
  id: string;
  community_id: string;
  name: string;
}

export interface CustomRoleCommand {
  custom_role_id: string;
  command_category_type: number;
  command_type: number;
  is_allow: boolean;
}

export interface RoleCustomRole {
  role_id: string;
  custom_role_id: string;
  community_id: string;
}

export interface RolePredefinedRole {
  role_id: string;
  predefined_role_id: string;
  community_id: string;
}

export interface LogicResult {
  ok: boolean;
  code: string;
  data: string;
}

export interface IAuthServiceClient {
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

  getPredefinedRoles(): Promise<PredefinedRole[]>;

  getPredefinedRole(id: number): Promise<PredefinedRole | undefined>;

  getCustomRoles(communityId: number): Promise<CustomRole[]>;
  getCustomRole(id: number): Promise<CustomRole | undefined>;
  createCustomRole(communityId: number, name: string): Promise<LogicResult>;
  deleteCustomRole(communityId: number, id: number): Promise<LogicResult>;

  getCustomRolePermissions(
    communityId: number,
    customRoleId: number,
  ): Promise<CustomRoleCommand[]>;
  updateCustomRolePermission(
    communityId: number,
    customRoleId: number,
    commandCategoryType: number,
    commandType: number,
    isAllow: boolean,
  ): Promise<LogicResult>;

  bindCustomRole(
    communityId: number,
    roleId: number,
    customRoleId: number,
  ): Promise<LogicResult>;
  unbindCustomRole(communityId: number, roleId: number): Promise<LogicResult>;

  bindPredefinedRole(
    roleId: number,
    predefinedRoleId: number,
    communityId: number,
  ): Promise<LogicResult>;
  unbindPredefinedRole(
    roleId: number,
    communityId: number,
  ): Promise<LogicResult>;

  getBoundCustomRole(
    communityId: number,
    roleId: number,
  ): Promise<RoleCustomRole | undefined>;
  getBoundPredefinedRole(
    communityId: number,
    roleId: number,
  ): Promise<RolePredefinedRole | undefined>;
}
