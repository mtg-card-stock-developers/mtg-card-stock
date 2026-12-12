import type { BaseServerConfig } from "@mtg-card-stock/core/config";

export interface ServerConfig extends BaseServerConfig {
  readonly adminApiKey: string;
}

export interface GrpcConfig {
  readonly utilityServiceUrl: string;
  readonly authServiceUrl: string;
  readonly featureServiceUrl: string;
  readonly identityServiceUrl: string;
}
