import "reflect-metadata";
import { bindMysqlDatabase } from "@mtg-card-stock/service-shared/database";
import {
  createLoggingInterceptor,
  type IGrpcServer,
  type ILoggingInterceptorFactory,
} from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import pino from "pino";
import { FeatureHandler } from "./handler/implement/FeatureHandler.ts";
import type { IFeatureHandler } from "./handler/interfaces/IFeatureHandler.ts";
import {
  CommonTypes,
  HandlerTypes,
  LogicTypes,
  RepoTypes,
  ServerTypes,
} from "./infrastructure/config/DIContainerTypes.ts";
import { loadLocalConfig } from "./infrastructure/config/Loaders.ts";
import { BotFeatureLogic } from "./logic/implement/BotFeatureLogic.ts";
import { FeatureToggleLogic } from "./logic/implement/FeatureToggleLogic.ts";
import type { IBotFeatureLogic } from "./logic/interfaces/IBotFeatureLogic.ts";
import type { IFeatureToggleLogic } from "./logic/interfaces/IFeatureToggleLogic.ts";
import { BotFeatureRepositoryImpl } from "./repository/implement/BotFeatureRepositoryImpl.ts";
import { FeatureToggleRepositoryImpl } from "./repository/implement/FeatureToggleRepositoryImpl.ts";
import type { IBotFeatureRepository } from "./repository/interfaces/IBotFeatureRepository.ts";
import type { IFeatureToggleRepository } from "./repository/interfaces/IFeatureToggleRepository.ts";
import { GrpcServer } from "./server/implement/GrpcServer.ts";

export async function createContainer(): Promise<Container> {
  const c = new Container();
  const { server: serverConfig, database: dbConfig } = await loadLocalConfig();

  c.bind(CommonTypes.ServerConfig).toConstantValue(serverConfig);
  c.bind(CommonTypes.Logger).toConstantValue(
    pino({ level: serverConfig.logLevel }),
  );

  bindMysqlDatabase(c, dbConfig);

  c.bind<IBotFeatureRepository>(RepoTypes.BotFeatureRepository).to(
    BotFeatureRepositoryImpl,
  );
  c.bind<IFeatureToggleRepository>(RepoTypes.FeatureToggleRepository).to(
    FeatureToggleRepositoryImpl,
  );

  c.bind<IBotFeatureLogic>(LogicTypes.BotFeatureLogic).to(BotFeatureLogic);
  c.bind<IFeatureToggleLogic>(LogicTypes.FeatureToggleLogic).to(
    FeatureToggleLogic,
  );

  c.bind<IFeatureHandler>(HandlerTypes.FeatureHandler).to(FeatureHandler);

  c.bind<ILoggingInterceptorFactory>(
    ServerTypes.LoggingInterceptor,
  ).toConstantValue(createLoggingInterceptor);
  c.bind<IGrpcServer>(ServerTypes.GrpcServer).to(GrpcServer);

  return c;
}
