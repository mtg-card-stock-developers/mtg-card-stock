import "reflect-metadata";
import { bindMysqlDatabase } from "@mtg-card-stock/service-shared/database";
import {
  createLoggingInterceptor,
  type IGrpcServer,
  type ILoggingInterceptorFactory,
} from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import pino from "pino";
import { ChannelHandler } from "./handler/implement/ChannelHandler.ts";
import { CommunityHandler } from "./handler/implement/CommunityHandler.ts";
import { IdentityHandler } from "./handler/implement/IdentityHandler.ts";
import { MessageHandler } from "./handler/implement/MessageHandler.ts";
import { RoleHandler } from "./handler/implement/RoleHandler.ts";
import { UserHandler } from "./handler/implement/UserHandler.ts";
import type { IChannelHandler } from "./handler/interfaces/IChannelHandler.ts";
import type { ICommunityHandler } from "./handler/interfaces/ICommunityHandler.ts";
import type { IIdentityHandler } from "./handler/interfaces/IIdentityHandler.ts";
import type { IMessageHandler } from "./handler/interfaces/IMessageHandler.ts";
import type { IRoleHandler } from "./handler/interfaces/IRoleHandler.ts";
import type { IUserHandler } from "./handler/interfaces/IUserHandler.ts";
import {
  CommonTypes,
  HandlerTypes,
  LogicTypes,
  RepoTypes,
  ServerTypes,
} from "./infrastructure/config/DIContainerTypes.ts";
import { loadLocalConfig } from "./infrastructure/config/Loaders.ts";
import { ChannelLogic } from "./logic/implement/ChannelLogic.ts";
import { CommunityLogic } from "./logic/implement/CommunityLogic.ts";
import { MessageLogic } from "./logic/implement/MessageLogic.ts";
import { RoleLogic } from "./logic/implement/RoleLogic.ts";
import { UserLogic } from "./logic/implement/UserLogic.ts";
import type { IChannelLogic } from "./logic/interfaces/IChannelLogic.ts";
import type { ICommunityLogic } from "./logic/interfaces/ICommunityLogic.ts";
import type { IMessageLogic } from "./logic/interfaces/IMessageLogic.ts";
import type { IRoleLogic } from "./logic/interfaces/IRoleLogic.ts";
import type { IUserLogic } from "./logic/interfaces/IUserLogic.ts";
import { ChannelRepositoryImpl } from "./repository/implement/ChannelRepositoryImpl.ts";
import { CommunityRepositoryImpl } from "./repository/implement/CommunityRepositoryImpl.ts";
import { MessageRepositoryImpl } from "./repository/implement/MessageRepositoryImpl.ts";
import { RoleRepositoryImpl } from "./repository/implement/RoleRepositoryImpl.ts";
import { UserRepositoryImpl } from "./repository/implement/UserRepositoryImpl.ts";
import type { IChannelRepository } from "./repository/interfaces/IChannelRepository.ts";
import type { ICommunityRepository } from "./repository/interfaces/ICommunityRepository.ts";
import type { IMessageRepository } from "./repository/interfaces/IMessageRepository.ts";
import type { IRoleRepository } from "./repository/interfaces/IRoleRepository.ts";
import type { IUserRepository } from "./repository/interfaces/IUserRepository.ts";
import { GrpcServer } from "./server/implement/GrpcServer.ts";

export async function createContainer(): Promise<Container> {
  const c = new Container();
  const { server: serverConfig, database: dbConfig } = await loadLocalConfig();

  c.bind(CommonTypes.ServerConfig).toConstantValue(serverConfig);
  c.bind(CommonTypes.Logger).toConstantValue(
    pino({ level: serverConfig.logLevel }),
  );

  bindMysqlDatabase(c, dbConfig);

  c.bind<ICommunityRepository>(RepoTypes.CommunityRepository).to(
    CommunityRepositoryImpl,
  );
  c.bind<IChannelRepository>(RepoTypes.ChannelRepository).to(
    ChannelRepositoryImpl,
  );
  c.bind<IRoleRepository>(RepoTypes.RoleRepository).to(RoleRepositoryImpl);
  c.bind<IUserRepository>(RepoTypes.UserRepository).to(UserRepositoryImpl);
  c.bind<IMessageRepository>(RepoTypes.MessageRepository).to(
    MessageRepositoryImpl,
  );

  c.bind<ICommunityLogic>(LogicTypes.CommunityLogic).to(CommunityLogic);
  c.bind<IChannelLogic>(LogicTypes.ChannelLogic).to(ChannelLogic);
  c.bind<IRoleLogic>(LogicTypes.RoleLogic).to(RoleLogic);
  c.bind<IUserLogic>(LogicTypes.UserLogic).to(UserLogic);
  c.bind<IMessageLogic>(LogicTypes.MessageLogic).to(MessageLogic);

  c.bind<ICommunityHandler>(HandlerTypes.CommunityHandler).to(CommunityHandler);
  c.bind<IChannelHandler>(HandlerTypes.ChannelHandler).to(ChannelHandler);
  c.bind<IRoleHandler>(HandlerTypes.RoleHandler).to(RoleHandler);
  c.bind<IUserHandler>(HandlerTypes.UserHandler).to(UserHandler);
  c.bind<IMessageHandler>(HandlerTypes.MessageHandler).to(MessageHandler);
  c.bind<IIdentityHandler>(HandlerTypes.IdentityHandler).to(IdentityHandler);

  c.bind<ILoggingInterceptorFactory>(
    ServerTypes.LoggingInterceptor,
  ).toConstantValue(createLoggingInterceptor);
  c.bind<IGrpcServer>(ServerTypes.GrpcServer).to(GrpcServer);

  return c;
}
