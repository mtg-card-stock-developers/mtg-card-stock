import { ValueObject } from "./ValueObject.js";

/** チャンネルのクライアント種別を表す値オブジェクト */
export class ChannelClientType extends ValueObject<number> {
  static Discord = new ChannelClientType(0);
}
