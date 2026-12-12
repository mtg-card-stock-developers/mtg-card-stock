import type * as grpc from "@grpc/grpc-js";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { UtilityHandler } from "../../src/handler/implement/UtilityHandler.ts";
import { ClientTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubUtilityServiceClient } from "../testHelpers.ts";

describe("UtilityHandler", () => {
  /**
   * gRPC callback のモックを作成する。
   * callback が呼ばれた際のエラーとレスポンスをキャプチャする。
   */
  function createMockCallback(): {
    callback: any;
    getResult: () => {
      error: grpc.ServiceError | null;
      response: { ok: boolean; code: string; data: string } | null;
    };
  } {
    let capturedError: grpc.ServiceError | null = null;
    let capturedResponse: { ok: boolean; code: string; data: string } | null =
      null;

    const callback = (
      error: grpc.ServiceError | null,
      response?: any | null,
    ) => {
      capturedError = error;
      if (response?.data) {
        const parsedData = JSON.parse(response.data);
        capturedResponse = {
          ok: response.ok,
          code: response.code,
          data: parsedData,
        } as any;
      } else if (response) {
        capturedResponse = response;
      } else {
        capturedResponse = null;
      }
    };

    return {
      callback,
      getResult: () => ({
        error: capturedError,
        response: capturedResponse,
      }),
    };
  }

  /**
   * テスト用の ServerUnaryCall モックを作成する。
   */
  function createMockCall(): any {
    return { request: { data: "{}" } };
  }

  describe("waiwai()", () => {
    it("should return { message: 'waiwai' } on success", async () => {
      const container = new Container();
      container.bind(ClientTypes.UtilityServiceClient).toConstantValue(
        createStubUtilityServiceClient({
          waiwai: async () => "waiwai",
        }),
      );
      container.bind(UtilityHandler).toSelf();
      const handler = container.get(UtilityHandler);

      const { callback, getResult } = createMockCallback();
      await handler.waiwai(createMockCall(), callback);

      const result = getResult();
      expect(result.error).to.be.null;
      expect(result.response).to.deep.equal({
        ok: true,
        code: "OK",
        data: { message: "waiwai" },
      });
    });

    it("should return gRPC error when client throws", async () => {
      const container = new Container();
      container.bind(ClientTypes.UtilityServiceClient).toConstantValue(
        createStubUtilityServiceClient({
          waiwai: async () => {
            throw new Error("connection refused");
          },
        }),
      );
      container.bind(UtilityHandler).toSelf();
      const handler = container.get(UtilityHandler);

      const { callback, getResult } = createMockCallback();
      await handler.waiwai(createMockCall(), callback);

      const result = getResult();
      expect(result.error).to.not.be.null;
      expect(result.error?.message).to.equal("connection refused");
    });

    it("should pass through gRPC status code from upstream ServiceError", async () => {
      const container = new Container();
      const upstreamError = Object.assign(new Error("not found"), { code: 5 });
      container.bind(ClientTypes.UtilityServiceClient).toConstantValue(
        createStubUtilityServiceClient({
          waiwai: async () => {
            throw upstreamError;
          },
        }),
      );
      container.bind(UtilityHandler).toSelf();
      const handler = container.get(UtilityHandler);

      const { callback, getResult } = createMockCallback();
      await handler.waiwai(createMockCall(), callback);

      const result = getResult();
      expect(result.error).to.not.be.null;
      expect((result.error as unknown as { code: number }).code).to.equal(5);
    });
  });
});
