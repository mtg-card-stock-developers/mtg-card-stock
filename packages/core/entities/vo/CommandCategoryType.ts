import { ValueObject } from "./ValueObject.js";

/** コマンドカテゴリ種別を表す値オブジェクト */
export class CommandCategoryType extends ValueObject<number> {
  static Basic = new CommandCategoryType(1);
  static Role = new CommandCategoryType(9);
  static System = new CommandCategoryType(99);
}
