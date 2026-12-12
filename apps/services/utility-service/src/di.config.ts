import "reflect-metadata";
import {
  createLoggingInterceptor,
  type IGrpcServer,
  type ILoggingInterceptorFactory,
} from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import pino from "pino";
import { UtilityHandler } from "./handler/implement/UtilityHandler.ts";
import type { IUtilityHandler } from "./handler/interfaces/IUtilityHandler.ts";
import {
  CommonTypes,
  HandlerTypes,
  LogicTypes,
  ServerTypes,
} from "./infrastructure/config/DIContainerTypes.ts";
import { loadLocalConfig } from "./infrastructure/config/Loaders.ts";
import { WaiwaiLogic } from "./logic/implement/WaiwaiLogic.ts";
import type { IWaiwaiLogic } from "./logic/interfaces/IWaiwaiLogic.ts";
import { GrpcServer } from "./server/implement/GrpcServer.ts";

export async function createContainer(): Promise<Container> {
  const { server: serverConfig } = await loadLocalConfig();
  const c = new Container();

  c.bind(CommonTypes.ServerConfig).toConstantValue(serverConfig);
  c.bind(CommonTypes.Logger).toConstantValue(
    pino({ level: serverConfig.logLevel }),
  );

  c.bind<ILoggingInterceptorFactory>(
    ServerTypes.LoggingInterceptor,
  ).toConstantValue(createLoggingInterceptor);
  c.bind<IGrpcServer>(ServerTypes.GrpcServer).to(GrpcServer);

  c.bind<IUtilityHandler>(HandlerTypes.UtilityHandler).to(UtilityHandler);
  c.bind<IWaiwaiLogic>(LogicTypes.WaiwaiLogic).to(WaiwaiLogic);

  return c;
}
