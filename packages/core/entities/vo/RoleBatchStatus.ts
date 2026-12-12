import { ValueObject } from "./ValueObject.js";

/** ロールのバッチ処理ステータスを表す値オブジェクト */
export class RoleBatchStatus extends ValueObject<number> {
  static Yet = new RoleBatchStatus(0);
  static Done = new RoleBatchStatus(1);
}
