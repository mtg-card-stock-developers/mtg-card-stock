import { ValueObject } from "./ValueObject.js";

/** メッセージのバッチ処理ステータスを表す値オブジェクト */
export class MessageBatchStatus extends ValueObject<number> {
  static Yet = new MessageBatchStatus(0);
  static Done = new MessageBatchStatus(1);
}
