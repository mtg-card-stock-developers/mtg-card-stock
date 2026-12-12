import type { CustomRoleId } from "../vo/CustomRoleId.js";
import type { RoleCustomRoleCommunityId } from "../vo/RoleCustomRoleCommunityId.js";
import type { RoleId } from "../vo/RoleId.js";

/** ロール × カスタムロール紐付け情報を転送する DTO */
export interface RoleCustomRoleDto {
  readonly communityId: RoleCustomRoleCommunityId;
  readonly roleId: RoleId;
  readonly customRoleId: CustomRoleId;
}
