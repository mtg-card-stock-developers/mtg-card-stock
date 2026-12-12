import { ValueObject } from "./ValueObject.js";

/** ユーザーのクライアント種別を表す値オブジェクト */
export class UserClientType extends ValueObject<number> {
  static Discord = new UserClientType(0);
}
