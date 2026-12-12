import { ValueObject } from "./ValueObject.js";

/** feature-toggle が適用されるサービスの種別を表す値オブジェクト */
export class ServiceType extends ValueObject<number> {
  /** Discord (Guild) */
  static Discord = new ServiceType(1);
}
