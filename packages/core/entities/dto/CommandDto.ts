import type { CommandCategoryType } from "../vo/CommandCategoryType.js";
import type { CommandName } from "../vo/CommandName.js";
import type { CommandType } from "../vo/CommandType.js";

/** コマンド情報を転送する DTO */
export interface CommandDto {
  readonly commandCategoryType: CommandCategoryType;
  readonly commandType: CommandType;
  readonly name: CommandName;
}
