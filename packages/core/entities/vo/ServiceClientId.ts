import { ValueObject } from "./ValueObject.js";

/** feature-toggle が適用されるサービスの外部クライアントID（例: Discord Guild ID）を表す値オブジェクト */
export class ServiceClientId extends ValueObject<bigint> {}
