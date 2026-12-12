import type * as grpc from "@grpc/grpc-js";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import type { WaiwaiResponse } from "../../src/handler/grpcTypes.ts";
import { UtilityHandler } from "../../src/handler/implement/UtilityHandler.ts";
import { LogicTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubWaiwaiLogic } from "../testHelpers.ts";

describe("UtilityHandler", () => {
  /**
   * gRPC callback のモックを作成する。
   * callback が呼ばれた際のエラーとレスポンスをキャプチャする。
   */
  function createMockCallback(): {
    callback: any;
    getResult: () => {
      error: grpc.ServiceError | null;
      response: WaiwaiResponse | null;
    };
  } {
    let capturedError: grpc.ServiceError | null = null;
    let capturedResponse: WaiwaiResponse | null = null;

    const callback = (
      error: grpc.ServiceError | null,
      response?: any | null,
    ) => {
      capturedError = error;
      if (response?.data) {
        try {
          capturedResponse = JSON.parse(response.data);
        } catch {
          capturedResponse = response.data as any;
        }
      } else if (response) {
        capturedResponse = response as WaiwaiResponse;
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
      container.bind(LogicTypes.WaiwaiLogic).toConstantValue(
        createStubWaiwaiLogic({
          execute: () => ({ message: "waiwai" }),
        }),
      );
      container.bind(UtilityHandler).toSelf();
      const handler = container.get(UtilityHandler);

      const { callback, getResult } = createMockCallback();
      await handler.waiwai(createMockCall(), callback);

      const result = getResult();
      expect(result.error).to.be.null;
      expect(result.response).to.deep.equal({ message: "waiwai" });
    });

    it("should return gRPC error when logic throws", async () => {
      const container = new Container();
      container.bind(LogicTypes.WaiwaiLogic).toConstantValue(
        createStubWaiwaiLogic({
          execute: () => {
            throw new Error("something went wrong");
          },
        }),
      );
      container.bind(UtilityHandler).toSelf();
      const handler = container.get(UtilityHandler);

      const { callback, getResult } = createMockCallback();
      await handler.waiwai(createMockCall(), callback);

      const result = getResult();
      expect(result.error).to.not.be.null;
      expect(result.error?.message).to.equal("something went wrong");
    });
  });
});
