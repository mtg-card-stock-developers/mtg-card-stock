import { ValueObject } from "./ValueObject.js";

/** ユーザーのバッチ処理ステータスを表す値オブジェクト */
export class UserBatchStatus extends ValueObject<number> {
  static Yet = new UserBatchStatus(0);
  static Done = new UserBatchStatus(1);
}
