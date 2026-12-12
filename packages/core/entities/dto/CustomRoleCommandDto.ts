import type { CommandCategoryType } from "../vo/CommandCategoryType.js";
import type { CommandType } from "../vo/CommandType.js";
import type { CustomRoleCommandCommunityId } from "../vo/CustomRoleCommandCommunityId.js";
import type { CustomRoleCommandIsAllow } from "../vo/CustomRoleCommandIsAllow.js";
import type { CustomRoleId } from "../vo/CustomRoleId.js";

/** カスタムロールコマンド情報を転送する DTO */
export interface CustomRoleCommandDto {
  readonly communityId: CustomRoleCommandCommunityId;
  readonly customRoleId: CustomRoleId;
  readonly commandCategoryType: CommandCategoryType;
  readonly commandType: CommandType;
  readonly isAllow: CustomRoleCommandIsAllow;
}
