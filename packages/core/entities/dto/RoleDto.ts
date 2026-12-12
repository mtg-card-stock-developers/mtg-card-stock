import type { RoleClientId } from "../vo/RoleClientId.js";
import type { RoleClientType } from "../vo/RoleClientType.js";
import type { RoleCommunityId } from "../vo/RoleCommunityId.js";

/** ロール情報を転送する DTO */
export interface RoleDto {
  readonly clientType: RoleClientType;
  readonly clientId: RoleClientId;
  readonly communityId: RoleCommunityId;
}
