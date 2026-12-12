import { ValueObject } from "./ValueObject.js";

/** メッセージのクライアント種別を表す値オブジェクト */
export class MessageClientType extends ValueObject<number> {
  static Discord = new MessageClientType(0);
}
