import { ValueObject } from "./ValueObject.js";

/** ユーザー種別を表す値オブジェクト */
export class UserType extends ValueObject<number> {
  static User = new UserType(0);
  static Bot = new UserType(1);
}
