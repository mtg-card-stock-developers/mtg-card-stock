import type { PredefinedRoleId } from "../vo/PredefinedRoleId.js";
import type { RoleId } from "../vo/RoleId.js";
import type { RolePredefinedRoleCommunityId } from "../vo/RolePredefinedRoleCommunityId.js";

/** ロール × 事前定義ロール紐付け情報を転送する DTO */
export interface RolePredefinedRoleDto {
  readonly roleId: RoleId;
  readonly predefinedRoleId: PredefinedRoleId;
  readonly communityId: RolePredefinedRoleCommunityId;
}
