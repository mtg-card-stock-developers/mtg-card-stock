import * as grpc from "@grpc/grpc-js";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import type { IFeatureServiceClient } from "../../src/client/interfaces/IFeatureServiceClient.ts";
import { FeatureHandler } from "../../src/handler/implement/FeatureHandler.ts";
import type { ServerConfig } from "../../src/infrastructure/config/ConfigTypes.ts";
import {
  ClientTypes,
  CommonTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubFeatureServiceClient } from "../testHelpers.ts";

describe("FeatureHandler", () => {
  function buildHandler(
    adminApiKey: string,
    overrides: Partial<IFeatureServiceClient> = {},
  ): FeatureHandler {
    const container = new Container();
    container
      .bind(ClientTypes.FeatureServiceClient)
      .toConstantValue(createStubFeatureServiceClient(overrides));
    container.bind<ServerConfig>(CommonTypes.ServerConfig).toConstantValue({
      grpcPort: 50051,
      logLevel: "info",
      useTls: false,
      adminApiKey,
    });
    container.bind(FeatureHandler).toSelf();
    return container.get(FeatureHandler);
  }

  it("rejects setFeatureToggle when ADMIN_API_KEY is empty string even if x-api-key is empty string", async () => {
    const handler = buildHandler("");
    const metadata = new grpc.Metadata();
    metadata.set("x-api-key", "");

    let capturedError: Parameters<grpc.sendUnaryData<unknown>>[0] = null;
    await handler.setFeatureToggle(
      {
        request: {
          data: JSON.stringify({
            community_id: 1,
            feature_name: "utility",
            is_enabled: true,
          }),
        },
        metadata,
      } as any,
      (err) => {
        capturedError = err;
      },
    );

    expect(capturedError).not.toBeNull();
    expect((capturedError as unknown as { code: number }).code).toBe(
      grpc.status.PERMISSION_DENIED,
    );
  });

  it("allows setFeatureToggle when non-empty ADMIN_API_KEY matches x-api-key", async () => {
    const handler = buildHandler("secret-admin-key", {
      setFeatureToggle: async () => true,
    });
    const metadata = new grpc.Metadata();
    metadata.set("x-api-key", "secret-admin-key");

    let capturedError: Parameters<grpc.sendUnaryData<unknown>>[0] = null;
    let capturedRes: any = null;
    await handler.setFeatureToggle(
      {
        request: {
          data: JSON.stringify({
            community_id: 1,
            feature_name: "utility",
            is_enabled: true,
          }),
        },
        metadata,
      } as any,
      (err, res) => {
        capturedError = err;
        capturedRes = res;
      },
    );

    expect(capturedError).toBeNull();
    expect(capturedRes?.ok).toBe(true);
    expect(JSON.parse(capturedRes.data)).toEqual({ success: true });
  });
});
