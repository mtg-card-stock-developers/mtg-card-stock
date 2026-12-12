import * as grpc from "@grpc/grpc-js";
import type { ILoggingInterceptorFactory } from "@mtg-card-stock/service-shared/grpc";
import { Container } from "inversify";
import { afterEach, describe, it } from "vitest";
import { AuthHandler } from "../../src/handler/implement/AuthHandler.ts";
import { FeatureHandler } from "../../src/handler/implement/FeatureHandler.ts";
import { IdentityHandler } from "../../src/handler/implement/IdentityHandler.ts";
import { UtilityHandler } from "../../src/handler/implement/UtilityHandler.ts";
import type { ServerConfig } from "../../src/infrastructure/config/ConfigTypes.ts";
import {
  ClientTypes,
  CommonTypes,
  HandlerTypes,
  ServerTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { GrpcServer } from "../../src/server/implement/GrpcServer.ts";
import {
  createMockLogger,
  createStubAuthServiceClient,
  createStubFeatureServiceClient,
  createStubIdentityServiceClient,
  createStubUtilityServiceClient,
} from "../testHelpers.ts";

describe("GrpcServer", () => {
  let server: GrpcServer;
  let container: Container;

  function setupContainer(): void {
    container = new Container();

    container.bind(CommonTypes.Logger).toConstantValue(createMockLogger());

    container.bind<ServerConfig>(CommonTypes.ServerConfig).toConstantValue({
      grpcPort: 50051,
      logLevel: "info",
      useTls: false,
      adminApiKey: "test-key",
    });

    const noOpInterceptorFactory: ILoggingInterceptorFactory = (_logger) => {
      return (_methodDescriptor, call) => {
        return new grpc.ServerInterceptingCall(call);
      };
    };
    container
      .bind<ILoggingInterceptorFactory>(ServerTypes.LoggingInterceptor)
      .toConstantValue(noOpInterceptorFactory);

    container.bind(ClientTypes.UtilityServiceClient).toConstantValue(
      createStubUtilityServiceClient({
        waiwai: async () => "waiwai",
      }),
    );
    container.bind(ClientTypes.FeatureServiceClient).toConstantValue(
      createStubFeatureServiceClient({
        getEnabledFeatures: async () => [],
      }),
    );
    container
      .bind(ClientTypes.IdentityServiceClient)
      .toConstantValue(createStubIdentityServiceClient());
    container
      .bind(ClientTypes.AuthServiceClient)
      .toConstantValue(createStubAuthServiceClient());

    container.bind(HandlerTypes.UtilityHandler).to(UtilityHandler);
    container.bind(HandlerTypes.FeatureHandler).to(FeatureHandler);
    container.bind(HandlerTypes.IdentityHandler).to(IdentityHandler);
    container.bind(HandlerTypes.AuthHandler).to(AuthHandler);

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
      await server.start(0);
    });
  });

  describe("stop()", () => {
    it("should stop gracefully after start", async () => {
      setupContainer();
      server = container.get<GrpcServer>(ServerTypes.GrpcServer);
      await server.start(0);
      await server.stop();
    });

    it("should return immediately if server was never started", async () => {
      setupContainer();
      server = container.get<GrpcServer>(ServerTypes.GrpcServer);
      await server.stop();
    });
  });
});
