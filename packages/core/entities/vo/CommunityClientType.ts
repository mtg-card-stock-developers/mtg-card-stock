import { ValueObject } from "./ValueObject.js";

/** コミュニティのクライアント種別を表す値オブジェクト */
export class CommunityClientType extends ValueObject<number> {
  static Discord = new CommunityClientType(0);
}
