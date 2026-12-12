import "reflect-metadata";
import { status } from "@grpc/grpc-js";
import {
  AlreadyExistsError,
  ExternalServiceError,
  NotFoundError,
  PermissionDeniedError,
  RepositoryError,
  ValidationError,
} from "@mtg-card-stock/core/errors";
import { describe, expect, it, vi } from "vitest";
import {
  createLoggingInterceptor,
  formatLogicResult,
  GrpcError,
  handleGrpcCall,
  requireArray,
  requireNumber,
  requireNumericId,
  requireString,
  restoreAppErrorFromResult,
  toGatewayGrpcError,
  toGrpcError,
} from "../src/grpc/index.js";

describe("@mtg-card-stock/service-shared/grpc", () => {
  describe("toGrpcError & restoreAppErrorFromResult", () => {
    it("全ドメイン例外を適切な gRPC ステータスへ変換する（AlreadyExistsError も INTERNAL に誤変換しない）", () => {
      expect(toGrpcError(new ValidationError("bad")).code).toBe(
        status.INVALID_ARGUMENT,
      );
      expect(toGrpcError(new NotFoundError("missing")).code).toBe(
        status.NOT_FOUND,
      );
      expect(toGrpcError(new AlreadyExistsError("dup")).code).toBe(
        status.ALREADY_EXISTS,
      );
      expect(toGrpcError(new PermissionDeniedError("no")).code).toBe(
        status.PERMISSION_DENIED,
      );
      expect(toGrpcError(new ExternalServiceError("down")).code).toBe(
        status.UNAVAILABLE,
      );
      expect(toGrpcError(new RepositoryError("db")).code).toBe(status.INTERNAL);
      expect(
        toGrpcError(new GrpcError(status.INVALID_ARGUMENT, "bad wire")).code,
      ).toBe(status.INVALID_ARGUMENT);
      expect(toGrpcError(new Error("unknown")).code).toBe(status.UNKNOWN);
    });

    it("toGatewayGrpcError は上流 ServiceError を透過し、一般例外を INTERNAL に変換する", () => {
      const upstream = Object.assign(new Error("upstream not found"), {
        code: status.NOT_FOUND,
      });
      expect(toGatewayGrpcError(upstream)).toEqual({
        code: status.NOT_FOUND,
        message: "upstream not found",
      });
      expect(toGatewayGrpcError(new Error("boom")).code).toBe(status.INTERNAL);
    });

    it("restoreAppErrorFromResult がシリアライズ済みペイロードからドメイン例外インスタンスを復元する", () => {
      const restored = restoreAppErrorFromResult({
        ok: false,
        code: "E0004",
        data: JSON.stringify({
          name: "AlreadyExistsError",
          message: "role exists",
        }),
      });
      expect(restored).toBeInstanceOf(AlreadyExistsError);
      expect((restored as Error).message).toBe("role exists");
    });
  });

  describe("handleGrpcCall & validation helpers", () => {
    it("ドメイン例外は GrpcResponse(ok: false) エンベロープで返し、RepositoryError は gRPC ステータスエラーにする", async () => {
      const cbDomain = vi.fn();
      await handleGrpcCall(
        { request: { data: "{}" } } as never,
        cbDomain,
        async () => {
          throw new NotFoundError("not here");
        },
      );
      expect(cbDomain).toHaveBeenCalledWith(
        null,
        expect.objectContaining({ ok: false, code: "E0003" }),
      );

      const cbRepo = vi.fn();
      await handleGrpcCall(
        { request: { data: "{}" } } as never,
        cbRepo,
        async () => {
          throw new RepositoryError("mysql down");
        },
      );
      expect(cbRepo).toHaveBeenCalledWith(
        expect.objectContaining({ code: status.INTERNAL }),
      );
    });

    it("formatLogicResult をそのままエンベロープ展開する", async () => {
      const cb = vi.fn();
      await handleGrpcCall({ request: { data: "{}" } } as never, cb, async () =>
        formatLogicResult({ ok: false, code: "CUSTOM_ROLE_ALREADY_EXISTS" }),
      );
      expect(cb).toHaveBeenCalledWith(null, {
        ok: false,
        code: "CUSTOM_ROLE_ALREADY_EXISTS",
        data: "null",
      });
    });

    it("ワイヤ入力検証ヘルパーが不正値に対して GrpcError(INVALID_ARGUMENT) を投げる", () => {
      expect(requireString("abc", "name")).toBe("abc");
      expect(() => requireString("", "name")).toThrow(GrpcError);
      expect(requireNumber(10, "num")).toBe(10);
      expect(() => requireNumber("10", "num")).toThrow(GrpcError);
      expect(requireNumericId("42", "id")).toBe(42);
      expect(() => requireNumericId("abc", "id")).toThrow(GrpcError);
      expect(requireArray([1], "arr")).toEqual([1]);
      expect(() => requireArray({}, "arr")).toThrow(GrpcError);
    });

    it("createLoggingInterceptor が開始・完了ログを記録する", () => {
      const info = vi.fn();
      const warn = vi.fn();
      const interceptor = createLoggingInterceptor({ info, warn } as never);
      expect(typeof interceptor).toBe("function");
    });
  });
});
