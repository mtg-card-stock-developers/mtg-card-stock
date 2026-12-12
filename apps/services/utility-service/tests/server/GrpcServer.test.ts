import * as grpc from "@grpc/grpc-js";
import type { GrpcServerStartDto } from "@mtg-card-stock/core/entities/dto";
import { GrpcPort } from "@mtg-card-stock/core/entities/vo";
import type { ILoggingInterceptorFactory } from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import { afterEach, describe, it } from "vitest";
import { UtilityHandler } from "../../src/handler/implement/UtilityHandler.ts";
import {
  CommonTypes,
  HandlerTypes,
  LogicTypes,
  ServerTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { GrpcServer } from "../../src/server/implement/GrpcServer.ts";
import { createMockLogger, createStubWaiwaiLogic } from "../testHelpers.ts";

describe("GrpcServer", () => {
  let server: GrpcServer;
  let container: Container;

  function setupContainer(): void {
    container = new Container();

    container.bind(CommonTypes.Logger).toConstantValue(createMockLogger());

    container.bind(CommonTypes.ServerConfig).toConstantValue({
      grpcPort: 50052,
      logLevel: "info",
      useTls: false,
    });

    const noOpInterceptorFactory: ILoggingInterceptorFactory = (_logger) => {
      return (_methodDescriptor, call) => {
        return new grpc.ServerInterceptingCall(call);
      };
    };
    container
      .bind<ILoggingInterceptorFactory>(ServerTypes.LoggingInterceptor)
      .toConstantValue(noOpInterceptorFactory);

    container.bind(LogicTypes.WaiwaiLogic).toConstantValue(
      createStubWaiwaiLogic({
        execute: () => ({ message: "waiwai" }),
      }),
    );

    container.bind(HandlerTypes.UtilityHandler).to(UtilityHandler);
    container.bind(ServerTypes.GrpcServer).to(GrpcServer);
  }

  afterEach(async () => {
    if (server) {
      await server.stop();
    }
  });

  describe("start()", () => {
    it("should bind to the specified port and start successfully", async () => {
      setupContainer();
      server = container.get<GrpcServer>(ServerTypes.GrpcServer);

      const params: GrpcServerStartDto = {
        port: new GrpcPort(0),
      };

      await server.start(params);
    });
  });

  describe("stop()", () => {
    it("should stop gracefully after start", async () => {
      setupContainer();
      server = container.get<GrpcServer>(ServerTypes.GrpcServer);

      const params: GrpcServerStartDto = {
        port: new GrpcPort(0),
      };
      await server.start(params);
      await server.stop();
    });

    it("should return immediately if server was never started", async () => {
      setupContainer();
      server = container.get<GrpcServer>(ServerTypes.GrpcServer);
      await server.stop();
    });
  });
});
