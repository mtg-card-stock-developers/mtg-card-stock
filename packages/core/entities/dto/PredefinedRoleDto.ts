import type { PredefinedRoleId } from "../vo/PredefinedRoleId.js";
import type { PredefinedRoleName } from "../vo/PredefinedRoleName.js";

/** 事前定義ロール情報を転送する DTO */
export interface PredefinedRoleDto {
  readonly id: PredefinedRoleId;
  readonly name: PredefinedRoleName;
}
