import type { LogicResultWirePayload } from "@mtg-card-stock/contracts/types";
import type {
  CommandCategoryType,
  CommandType,
  CommunityId,
  CustomRoleCommandIsAllow,
  CustomRoleId,
  CustomRoleName,
  PredefinedRoleId,
  PredefinedRoleName,
  Primitive,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";

export type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
export type LogicResultResponse = LogicResultWirePayload;

export interface BoolResponse {
  result: boolean;
}

export interface PredefinedRoleMessage {
  id: Primitive<PredefinedRoleId>;
  name: Primitive<PredefinedRoleName>;
}

export interface PredefinedRoleResponse {
  role?: PredefinedRoleMessage;
}

export interface PredefinedRolesResponse {
  roles: PredefinedRoleMessage[];
}

export interface CustomRoleMessage {
  id: Primitive<CustomRoleId>;
  community_id: Primitive<CommunityId>;
  name: Primitive<CustomRoleName>;
}

export interface CustomRolesResponse {
  roles: CustomRoleMessage[];
}

export interface CustomRoleResponse {
  role?: CustomRoleMessage;
}

export interface CustomRoleCommandMessage {
  custom_role_id: Primitive<CustomRoleId>;
  command_category_type: Primitive<CommandCategoryType>;
  command_type: Primitive<CommandType>;
  is_allow: Primitive<CustomRoleCommandIsAllow>;
}

export interface CustomRoleCommandsResponse {
  permissions: CustomRoleCommandMessage[];
}

export interface RoleCustomRoleMessage {
  role_id: Primitive<RoleId>;
  custom_role_id: Primitive<CustomRoleId>;
  community_id: Primitive<CommunityId>;
}

export interface RoleCustomRoleResponse {
  role_custom_role?: RoleCustomRoleMessage;
}

export interface RolePredefinedRoleMessage {
  role_id: Primitive<RoleId>;
  predefined_role_id: Primitive<PredefinedRoleId>;
  community_id: Primitive<CommunityId>;
}

export interface RolePredefinedRoleResponse {
  role_predefined_role?: RolePredefinedRoleMessage;
}

export interface CheckPermissionRequest {
  community_id: Primitive<CommunityId>;
  user_role_ids: number[];
  command_category_type: Primitive<CommandCategoryType>;
  command_type: Primitive<CommandType>;
}

export interface GetPredefinedRoleRequest {
  id: Primitive<PredefinedRoleId>;
}

export interface BindPredefinedRoleRequest {
  role_id: Primitive<RoleId>;
  predefined_role_id: Primitive<PredefinedRoleId>;
  community_id: Primitive<CommunityId>;
}

export interface UnbindPredefinedRoleRequest {
  role_id: Primitive<RoleId>;
  community_id: Primitive<CommunityId>;
}

export interface GetCustomRolesRequest {
  community_id: Primitive<CommunityId>;
}

export interface GetCustomRoleRequest {
  id: Primitive<CustomRoleId>;
}

export interface CreateCustomRoleRequest {
  community_id: Primitive<CommunityId>;
  name: Primitive<CustomRoleName>;
}

export interface DeleteCustomRoleRequest {
  community_id: Primitive<CommunityId>;
  id: Primitive<CustomRoleId>;
}

export interface GetCustomRolePermissionsRequest {
  community_id: Primitive<CommunityId>;
  custom_role_id: Primitive<CustomRoleId>;
}

export interface UpdateCustomRolePermissionRequest {
  community_id: Primitive<CommunityId>;
  custom_role_id: Primitive<CustomRoleId>;
  command_category_type: Primitive<CommandCategoryType>;
  command_type: Primitive<CommandType>;
  is_allow: Primitive<CustomRoleCommandIsAllow>;
}

export interface BindCustomRoleRequest {
  community_id: Primitive<CommunityId>;
  role_id: Primitive<RoleId>;
  custom_role_id: Primitive<CustomRoleId>;
}

export interface UnbindCustomRoleRequest {
  community_id: Primitive<CommunityId>;
  role_id: Primitive<RoleId>;
}

export interface GetBoundCustomRoleRequest {
  community_id: Primitive<CommunityId>;
  role_id: Primitive<RoleId>;
}

export interface GetBoundPredefinedRoleRequest {
  community_id: Primitive<CommunityId>;
  role_id: Primitive<RoleId>;
}
