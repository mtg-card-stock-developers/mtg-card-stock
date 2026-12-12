import type * as grpc from "@grpc/grpc-js";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import type { IAuthServiceClient } from "../../src/client/interfaces/IAuthServiceClient.ts";
import { AuthHandler } from "../../src/handler/implement/AuthHandler.ts";
import { ClientTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubAuthServiceClient } from "../testHelpers.ts";

describe("AuthHandler (pure BFF proxy)", () => {
  function buildHandler(overrides: Partial<IAuthServiceClient>): AuthHandler {
    const container = new Container();
    container
      .bind(ClientTypes.AuthServiceClient)
      .toConstantValue(createStubAuthServiceClient(overrides));
    container.bind(AuthHandler).toSelf();
    return container.get(AuthHandler);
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
        capturedResponse = JSON.parse(response.data) as T;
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

  describe("checkCustomRolePermission()", () => {
    it("should forward directly to authServiceClient without FeatureService business logic", async () => {
      let capturedArgs: unknown[] = [];
      const handler = buildHandler({
        checkCustomRolePermission: async (...args) => {
          capturedArgs = args;
          return true;
        },
      });
      const { callback, result } = makeCallback<{ result: boolean }>();
      await handler.checkCustomRolePermission(
        makeCall({
          community_id: "1",
          user_role_ids: ["10", "20"],
          command_category_type: 1,
          command_type: 1,
        }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({ result: true });
      expect(capturedArgs).toEqual([1, [10, 20], 1, 1]);
    });

    it("should pass through gRPC ServiceError code from upstream", async () => {
      const upstreamError = Object.assign(new Error("permission denied"), {
        code: 7,
      });
      const handler = buildHandler({
        checkCustomRolePermission: async () => {
          throw upstreamError;
        },
      });
      const { callback, result } = makeCallback<{ result: boolean }>();
      await handler.checkCustomRolePermission(
        makeCall({
          community_id: "1",
          user_role_ids: [],
          command_category_type: 1,
          command_type: 1,
        }),
        callback,
      );
      expect(result().error).to.not.be.null;
      expect((result().error as unknown as { code: number }).code).to.equal(7);
    });

    it("should wrap unexpected errors as INTERNAL", async () => {
      const handler = buildHandler({
        checkCustomRolePermission: async () => {
          throw new Error("connection refused");
        },
      });
      const { callback, result } = makeCallback<{ result: boolean }>();
      await handler.checkCustomRolePermission(
        makeCall({
          community_id: "1",
          user_role_ids: [],
          command_category_type: 1,
          command_type: 1,
        }),
        callback,
      );
      expect(result().error).to.not.be.null;
      expect(result().error?.message).to.equal("connection refused");
    });
  });

  describe("checkPredefinedRolePermission()", () => {
    it("should return { result: false } on success", async () => {
      const handler = buildHandler({
        checkPredefinedRolePermission: async () => false,
      });
      const { callback, result } = makeCallback<{ result: boolean }>();
      await handler.checkPredefinedRolePermission(
        makeCall({
          community_id: "5",
          user_role_ids: ["100"],
          command_category_type: 2,
          command_type: 3,
        }),
        callback,
      );
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({ result: false });
    });
  });

  describe("getPredefinedRoles()", () => {
    it("should return roles list on success", async () => {
      const handler = buildHandler({
        getPredefinedRoles: async () => [
          { id: "1", name: "Admin" },
          { id: "2", name: "Member" },
        ],
      });
      const { callback, result } = makeCallback<{
        roles: { id: string; name: string }[];
      }>();
      await handler.getPredefinedRoles(makeCall({}), callback);
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        roles: [
          { id: "1", name: "Admin" },
          { id: "2", name: "Member" },
        ],
      });
    });

    it("should return empty roles list when none exist", async () => {
      const handler = buildHandler({
        getPredefinedRoles: async () => [],
      });
      const { callback, result } = makeCallback<{
        roles: { id: string; name: string }[];
      }>();
      await handler.getPredefinedRoles(makeCall({}), callback);
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({ roles: [] });
    });
  });

  describe("getPredefinedRole()", () => {
    it("should return role when found", async () => {
      const handler = buildHandler({
        getPredefinedRole: async () => ({ id: "3", name: "Moderator" }),
      });
      const { callback, result } = makeCallback<{
        role?: { id: string; name: string };
      }>();
      await handler.getPredefinedRole(makeCall({ id: "3" }), callback);
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({
        role: { id: "3", name: "Moderator" },
      });
    });

    it("should return empty object when role not found", async () => {
      const handler = buildHandler({
        getPredefinedRole: async () => undefined,
      });
      const { callback, result } = makeCallback<{
        role?: { id: string; name: string };
      }>();
      await handler.getPredefinedRole(makeCall({ id: "99" }), callback);
      expect(result().error).to.be.null;
      expect(result().response).to.deep.equal({});
    });

    it("should pass through gRPC ServiceError from upstream", async () => {
      const upstreamError = Object.assign(new Error("not found"), { code: 5 });
      const handler = buildHandler({
        getPredefinedRole: async () => {
          throw upstreamError;
        },
      });
      const { callback, result } = makeCallback<{
        role?: { id: string; name: string };
      }>();
      await handler.getPredefinedRole(makeCall({ id: "1" }), callback);
      expect(result().error).to.not.be.null;
      expect((result().error as unknown as { code: number }).code).to.equal(5);
    });
  });
});
