import type { RoleClientId } from "../vo/RoleClientId.js";
import type { RoleId } from "../vo/RoleId.js";

/** 削除対象ロールを識別する DTO */
export interface DeletedRoleTargetDto {
  readonly id: RoleId;
  readonly clientId: RoleClientId;
}
