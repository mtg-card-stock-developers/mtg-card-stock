import "reflect-metadata";
import { bindMysqlDatabase } from "@mtg-card-stock/service-shared/database";
import {
  createLoggingInterceptor,
  type IGrpcServer,
  type ILoggingInterceptorFactory,
} from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import pino from "pino";
import { AuthHandler } from "./handler/implement/AuthHandler.ts";
import type { IAuthHandler } from "./handler/interfaces/IAuthHandler.ts";
import {
  CommonTypes,
  HandlerTypes,
  LogicTypes,
  RepoTypes,
  ServerTypes,
} from "./infrastructure/config/DIContainerTypes.ts";
import { loadLocalConfig } from "./infrastructure/config/Loaders.ts";
import { CustomRoleLogic } from "./logic/implement/CustomRoleLogic.ts";
import { PredefinedRoleLogic } from "./logic/implement/PredefinedRoleLogic.ts";
import type { ICustomRoleLogic } from "./logic/interfaces/ICustomRoleLogic.ts";
import type { IPredefinedRoleLogic } from "./logic/interfaces/IPredefinedRoleLogic.ts";
import { CustomRoleCommandRepositoryImpl } from "./repository/implement/CustomRoleCommandRepositoryImpl.ts";
import { CustomRoleRepositoryImpl } from "./repository/implement/CustomRoleRepositoryImpl.ts";
import { PredefinedRoleCommandRepositoryImpl } from "./repository/implement/PredefinedRoleCommandRepositoryImpl.ts";
import { PredefinedRoleRepositoryImpl } from "./repository/implement/PredefinedRoleRepositoryImpl.ts";
import { RoleCustomRoleRepositoryImpl } from "./repository/implement/RoleCustomRoleRepositoryImpl.ts";
import { RolePredefinedRoleRepositoryImpl } from "./repository/implement/RolePredefinedRoleRepositoryImpl.ts";
import type { ICustomRoleCommandRepository } from "./repository/interfaces/ICustomRoleCommandRepository.ts";
import type { ICustomRoleRepository } from "./repository/interfaces/ICustomRoleRepository.ts";
import type { IPredefinedRoleCommandRepository } from "./repository/interfaces/IPredefinedRoleCommandRepository.ts";
import type { IPredefinedRoleRepository } from "./repository/interfaces/IPredefinedRoleRepository.ts";
import type { IRoleCustomRoleRepository } from "./repository/interfaces/IRoleCustomRoleRepository.ts";
import type { IRolePredefinedRoleRepository } from "./repository/interfaces/IRolePredefinedRoleRepository.ts";
import { GrpcServer } from "./server/implement/GrpcServer.ts";

export async function createContainer(): Promise<Container> {
  const c = new Container();
  const { server: serverConfig, database: dbConfig } = await loadLocalConfig();

  c.bind(CommonTypes.ServerConfig).toConstantValue(serverConfig);
  c.bind(CommonTypes.Logger).toConstantValue(
    pino({ level: serverConfig.logLevel }),
  );

  bindMysqlDatabase(c, dbConfig);

  c.bind<IPredefinedRoleRepository>(RepoTypes.PredefinedRoleRepository).to(
    PredefinedRoleRepositoryImpl,
  );
  c.bind<IPredefinedRoleCommandRepository>(
    RepoTypes.PredefinedRoleCommandRepository,
  ).to(PredefinedRoleCommandRepositoryImpl);
  c.bind<IRolePredefinedRoleRepository>(
    RepoTypes.RolePredefinedRoleRepository,
  ).to(RolePredefinedRoleRepositoryImpl);
  c.bind<IRoleCustomRoleRepository>(RepoTypes.RoleCustomRoleRepository).to(
    RoleCustomRoleRepositoryImpl,
  );
  c.bind<ICustomRoleRepository>(RepoTypes.CustomRoleRepository).to(
    CustomRoleRepositoryImpl,
  );
  c.bind<ICustomRoleCommandRepository>(
    RepoTypes.CustomRoleCommandRepository,
  ).to(CustomRoleCommandRepositoryImpl);

  c.bind<IPredefinedRoleLogic>(LogicTypes.PredefinedRoleLogic).to(
    PredefinedRoleLogic,
  );
  c.bind<ICustomRoleLogic>(LogicTypes.CustomRoleLogic).to(CustomRoleLogic);

  c.bind<IAuthHandler>(HandlerTypes.AuthHandler).to(AuthHandler);

  c.bind<ILoggingInterceptorFactory>(
    ServerTypes.LoggingInterceptor,
  ).toConstantValue(createLoggingInterceptor);
  c.bind<IGrpcServer>(ServerTypes.GrpcServer).to(GrpcServer);

  return c;
}
