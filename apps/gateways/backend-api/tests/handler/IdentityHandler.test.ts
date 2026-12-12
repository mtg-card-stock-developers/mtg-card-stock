import type * as grpc from "@grpc/grpc-js";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import type { IIdentityServiceClient } from "../../src/client/interfaces/IIdentityServiceClient.ts";
import { IdentityHandler } from "../../src/handler/implement/IdentityHandler.ts";
import { ClientTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubIdentityServiceClient } from "../testHelpers.ts";

describe("IdentityHandler", () => {
  // ----------------------------------------------------------------
  // ヘルパー
  // ----------------------------------------------------------------

  function buildHandler(
    overrides: Partial<IIdentityServiceClient>,
  ): IdentityHandler {
    const container = new Container();
    container
      .bind(ClientTypes.IdentityServiceClient)
      .toConstantValue(createStubIdentityServiceClient(overrides));
    container.bind(IdentityHandler).toSelf();
    return container.get(IdentityHandler);
  }

  function makeCall<T>(request: T): any {
    return { request: { data: JSON.stringify(request) } };
  }

  function makeCallback<T>(): {
    callback: any;
    result: () => { error: grpc.ServiceError | null; response: T | null };
  } {
    let capturedError: grpc.ServiceError | null = null;
    let capturedResponse: T | null = null;
    const callback = (
      error: grpc.ServiceError | null,
      response?: any | null,
    ) => {
      capturedError = error;
      if (response?.data) {
        const parsedData = JSON.parse(response.data) as T;
        capturedResponse = {
          ok: response.ok,
          code: response.code,
          data: parsedData,
        } as any;
      } else if (response) {
        capturedResponse = response as T;
      } else {
        capturedResponse = null;
      }
    };
    return {
      callback,
      result: () => ({ error: capturedError, response: capturedResponse }),
    };
  }

  // ----------------------------------------------------------------
  // communityCreate
  // ----------------------------------------------------------------

  describe("communityCreate()", () => {
    it("should return id as string on success", async () => {
      const handler = buildHandler({
        communityCreate: async () => 42n,
      });
      const { callback, result } = makeCallback<{ id: string }>();
      await handler.communityCreate(
        makeCall({ client_type: 1, client_id: "99" }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        ok: true,
        code: "OK",
        data: { id: "42" },
      });
    });

    it("should pass through gRPC ServiceError code from upstream", async () => {
      const upstreamError = Object.assign(new Error("not found"), { code: 5 });
      const handler = buildHandler({
        communityCreate: async () => {
          throw upstreamError;
        },
      });
      const { callback, result } = makeCallback<{ id: string }>();
      await handler.communityCreate(
        makeCall({ client_type: 1, client_id: "1" }),
        callback,
      );
      expect(result().error).to.not.be.null;
      expect((result().error as unknown as { code: number }).code).to.equal(5);
    });

    it("should wrap unexpected errors as INTERNAL", async () => {
      const handler = buildHandler({
        communityCreate: async () => {
          throw new Error("connection refused");
        },
      });
      const { callback, result } = makeCallback<{ id: string }>();
      await handler.communityCreate(
        makeCall({ client_type: 1, client_id: "1" }),
        callback,
      );
      expect(result().error).to.not.be.null;
      expect(result().error?.message).to.equal("connection refused");
    });
  });

  // ----------------------------------------------------------------
  // communityDelete
  // ----------------------------------------------------------------

  describe("communityDelete()", () => {
    it("should return { success: true } on success", async () => {
      const handler = buildHandler({
        communityDelete: async () => true,
      });
      const { callback, result } = makeCallback<{ success: boolean }>();
      await handler.communityDelete(
        makeCall({ client_type: 1, client_id: "99" }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        ok: true,
        code: "OK",
        data: { success: true },
      });
    });
  });

  // ----------------------------------------------------------------
  // channelBulkCreate
  // ----------------------------------------------------------------

  describe("channelBulkCreate()", () => {
    it("should return { success: true } when client succeeds", async () => {
      const handler = buildHandler({
        channelBulkCreate: async () => true,
      });
      const { callback, result } = makeCallback<{ success: boolean }>();
      await handler.channelBulkCreate(
        makeCall({
          channels: [
            {
              client_type: 1,
              client_id: "10",
              community_id: "20",
              channel_type: 0,
            },
          ],
        }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        ok: true,
        code: "OK",
        data: { success: true },
      });
    });
  });

  // ----------------------------------------------------------------
  // userGetId (nullable id)
  // ----------------------------------------------------------------

  describe("userGetId()", () => {
    it("should return { id } when found", async () => {
      const handler = buildHandler({
        userGetId: async () => 7n,
      });
      const { callback, result } = makeCallback<{ id?: string }>();
      await handler.userGetId(
        makeCall({ client_type: 1, client_id: "5", community_id: "3" }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        ok: true,
        code: "OK",
        data: { id: "7" },
      });
    });

    it("should return {} when not found (null id)", async () => {
      const handler = buildHandler({
        userGetId: async () => null,
      });
      const { callback, result } = makeCallback<{ id?: string }>();
      await handler.userGetId(
        makeCall({ client_type: 1, client_id: "5", community_id: "3" }),
        callback,
      );
      expect(result().error).to.be.null;
      // id is null, so it gets mapped to {} by handleGrpcCall generically
      expect(result().response).to.deep.equal({
        ok: true,
        code: "OK",
        data: {},
      });
    });
  });

  // ----------------------------------------------------------------
  // messageFindOrCreate
  // ----------------------------------------------------------------

  describe("messageFindOrCreate()", () => {
    it("should return id as string on success", async () => {
      const handler = buildHandler({
        messageFindOrCreate: async () => 100n,
      });
      const { callback, result } = makeCallback<{ id: string }>();
      await handler.messageFindOrCreate(
        makeCall({
          client_type: 1,
          client_id: "1",
          community_id: "2",
          user_id: "3",
          channel_id: "4",
        }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        ok: true,
        code: "OK",
        data: { id: "100" },
      });
    });
  });
});
