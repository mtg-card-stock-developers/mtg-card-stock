import "reflect-metadata";
import {
  createLoggingInterceptor,
  type IGrpcServer,
  type ILoggingInterceptorFactory,
} from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import pino from "pino";
import { AuthServiceClient } from "./client/implement/AuthServiceClient.ts";
import { FeatureServiceClient } from "./client/implement/FeatureServiceClient.ts";
import { IdentityServiceClient } from "./client/implement/IdentityServiceClient.ts";
import { UtilityServiceClient } from "./client/implement/UtilityServiceClient.ts";
import type { IAuthServiceClient } from "./client/interfaces/IAuthServiceClient.ts";
import type { IFeatureServiceClient } from "./client/interfaces/IFeatureServiceClient.ts";
import type { IIdentityServiceClient } from "./client/interfaces/IIdentityServiceClient.ts";
import type { IUtilityServiceClient } from "./client/interfaces/IUtilityServiceClient.ts";
import { AuthHandler } from "./handler/implement/AuthHandler.ts";
import { FeatureHandler } from "./handler/implement/FeatureHandler.ts";
import { IdentityHandler } from "./handler/implement/IdentityHandler.ts";
import { UtilityHandler } from "./handler/implement/UtilityHandler.ts";
import type { IAuthHandler } from "./handler/interfaces/IAuthHandler.ts";
import type { IFeatureHandler } from "./handler/interfaces/IFeatureHandler.ts";
import type { IIdentityHandler } from "./handler/interfaces/IIdentityHandler.ts";
import type { IUtilityHandler } from "./handler/interfaces/IUtilityHandler.ts";
import {
  ClientTypes,
  CommonTypes,
  HandlerTypes,
  ServerTypes,
} from "./infrastructure/config/DIContainerTypes.ts";
import {
  type GrpcConfig,
  loadLocalConfig,
  type ServerConfig,
} from "./infrastructure/config/Loaders.ts";
import { GrpcServer } from "./server/implement/GrpcServer.ts";

export async function createContainer(): Promise<Container> {
  const config = await loadLocalConfig();
  const container = new Container();

  container
    .bind(CommonTypes.Logger)
    .toConstantValue(pino({ level: config.logLevel }));

  container
    .bind<ServerConfig & GrpcConfig>(CommonTypes.ServerConfig)
    .toConstantValue(config);

  container
    .bind<IGrpcServer>(ServerTypes.GrpcServer)
    .to(GrpcServer)
    .inSingletonScope();

  container
    .bind<ILoggingInterceptorFactory>(ServerTypes.LoggingInterceptor)
    .toConstantValue(createLoggingInterceptor);

  // Handlers
  container
    .bind<IUtilityHandler>(HandlerTypes.UtilityHandler)
    .to(UtilityHandler)
    .inSingletonScope();
  container
    .bind<IFeatureHandler>(HandlerTypes.FeatureHandler)
    .to(FeatureHandler)
    .inSingletonScope();
  container
    .bind<IIdentityHandler>(HandlerTypes.IdentityHandler)
    .to(IdentityHandler)
    .inSingletonScope();
  container
    .bind<IAuthHandler>(HandlerTypes.AuthHandler)
    .to(AuthHandler)
    .inSingletonScope();

  // Service Clients
  container
    .bind<IUtilityServiceClient>(ClientTypes.UtilityServiceClient)
    .to(UtilityServiceClient)
    .inSingletonScope();
  container
    .bind<IAuthServiceClient>(ClientTypes.AuthServiceClient)
    .to(AuthServiceClient)
    .inSingletonScope();
  container
    .bind<IFeatureServiceClient>(ClientTypes.FeatureServiceClient)
    .to(FeatureServiceClient)
    .inSingletonScope();
  container
    .bind<IIdentityServiceClient>(ClientTypes.IdentityServiceClient)
    .to(IdentityServiceClient)
    .inSingletonScope();

  return container;
}
