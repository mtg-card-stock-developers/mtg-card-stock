import type { CustomRoleCommunityId } from "../vo/CustomRoleCommunityId.js";
import type { CustomRoleId } from "../vo/CustomRoleId.js";
import type { CustomRoleName } from "../vo/CustomRoleName.js";

/** カスタムロール情報を転送する DTO */
export interface CustomRoleDto {
  readonly id: CustomRoleId;
  readonly communityId: CustomRoleCommunityId;
  readonly name: CustomRoleName;
}
