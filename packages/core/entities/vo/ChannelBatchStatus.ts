import { ValueObject } from "./ValueObject.js";

/** チャンネルのバッチ処理ステータスを表す値オブジェクト */
export class ChannelBatchStatus extends ValueObject<number> {
  static Yet = new ChannelBatchStatus(0);
  static Done = new ChannelBatchStatus(1);
}
