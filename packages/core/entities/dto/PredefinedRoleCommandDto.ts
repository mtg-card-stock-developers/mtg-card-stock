import type { CommandCategoryType } from "../vo/CommandCategoryType.js";
import type { CommandType } from "../vo/CommandType.js";
import type { PredefinedRoleCommandIsAllow } from "../vo/PredefinedRoleCommandIsAllow.js";
import type { PredefinedRoleId } from "../vo/PredefinedRoleId.js";

/** 事前定義ロールコマンド情報を転送する DTO */
export interface PredefinedRoleCommandDto {
  readonly predefinedRoleId: PredefinedRoleId;
  readonly commandCategoryType: CommandCategoryType;
  readonly commandType: CommandType;
  readonly isAllow: PredefinedRoleCommandIsAllow;
}
