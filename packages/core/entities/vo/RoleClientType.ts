import { ValueObject } from "./ValueObject.js";

/** ロールのクライアント種別を表す値オブジェクト */
export class RoleClientType extends ValueObject<number> {
  static Discord = new RoleClientType(0);
}
