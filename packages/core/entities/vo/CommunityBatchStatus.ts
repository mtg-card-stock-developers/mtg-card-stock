import { ValueObject } from "./ValueObject.js";

/** コミュニティのバッチ処理ステータスを表す値オブジェクト */
export class CommunityBatchStatus extends ValueObject<number> {
  static Yet = new CommunityBatchStatus(0);
  static Done = new CommunityBatchStatus(1);
}
