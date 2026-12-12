import { getConfig, resolveServerConfig } from "@mtg-card-stock/core/config";
import parsedConfigImport from "../../config/config.json" with { type: "json" };
import type { GrpcConfig, ServerConfig } from "./ConfigTypes.ts";

export type { GrpcConfig, ServerConfig } from "./ConfigTypes.ts";

export interface LocalJsonConfig {
  readonly server: ServerConfig;
  readonly grpc: GrpcConfig;
}

const parsedConfig = parsedConfigImport as LocalJsonConfig;

function resolveDownstreamUrl(
  explicitEnvUrl: string | undefined,
  defaultUrl: string,
  serviceBaseHost: string | undefined,
): string {
  if (explicitEnvUrl) {
    return explicitEnvUrl;
  }
  const trimmedHost = serviceBaseHost?.trim();
  if (!trimmedHost) {
    return defaultUrl;
  }
  const colonIdx = defaultUrl.lastIndexOf(":");
  if (colonIdx === -1) {
    return trimmedHost;
  }
  return `${trimmedHost}${defaultUrl.slice(colonIdx)}`;
}

export async function loadLocalConfig(
  configOverride?: LocalJsonConfig,
): Promise<ServerConfig & GrpcConfig> {
  if (configOverride) {
    const validatedServer = await resolveServerConfig(
      parsedConfig.server,
      configOverride.server,
    );
    return {
      ...validatedServer,
      ...configOverride.grpc,
    };
  }

  const [
    baseServer,
    envAdminApiKey,
    envServiceBaseHost,
    envUtilityUrl,
    envAuthUrl,
    envFeatureUrl,
    envIdentityUrl,
  ] = await Promise.all([
    resolveServerConfig(parsedConfig.server),
    getConfig("ADMIN_API_KEY"),
    getConfig("SERVICE_BASE_HOST"),
    getConfig("UTILITY_SERVICE_URL"),
    getConfig("AUTH_SERVICE_URL"),
    getConfig("FEATURE_SERVICE_URL"),
    getConfig("IDENTITY_SERVICE_URL"),
  ]);

  const server: ServerConfig = {
    ...baseServer,
    adminApiKey: envAdminApiKey ?? parsedConfig.server.adminApiKey,
  };

  const grpc: GrpcConfig = {
    utilityServiceUrl: resolveDownstreamUrl(
      envUtilityUrl,
      parsedConfig.grpc.utilityServiceUrl,
      envServiceBaseHost,
    ),
    authServiceUrl: resolveDownstreamUrl(
      envAuthUrl,
      parsedConfig.grpc.authServiceUrl,
      envServiceBaseHost,
    ),
    featureServiceUrl: resolveDownstreamUrl(
      envFeatureUrl,
      parsedConfig.grpc.featureServiceUrl,
      envServiceBaseHost,
    ),
    identityServiceUrl: resolveDownstreamUrl(
      envIdentityUrl,
      parsedConfig.grpc.identityServiceUrl,
      envServiceBaseHost,
    ),
  };

  return {
    ...server,
    ...grpc,
  };
}
