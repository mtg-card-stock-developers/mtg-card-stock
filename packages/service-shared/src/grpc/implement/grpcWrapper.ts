import * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
import {
  AppError,
  ErrorCode,
  RepositoryError,
  ValidationError,
} from "@mtg-card-stock/core/errors";
import { GrpcError, toGatewayGrpcError, toGrpcError } from "./grpcErrors.js";

const { status } = grpc;

export type LogicResultResponsePayload = {
  _isLogicResult: true;
  ok: boolean;
  code: string;
  data?: unknown;
};

export interface HandleGrpcCallOptions {
  /** BFF Gateway の場合は true（予期しない例外を INTERNAL へマップ） */
  isGateway?: boolean;
}

/**
 * Unary gRPC ハンドラ呼び出しを共通エンベロープ変換・エラーハンドリングでラップする。
 * - 業務例外 (`AppError` サブクラスのうち `RepositoryError` 以外) は `GrpcResponse(ok: false)` として構造化返却
 * - インフラ障害 (`RepositoryError` / 上流 `ServiceError` / `GrpcError`) は gRPC ステータスエラーとして返却
 */
export async function handleGrpcCall<TReq, TRes>(
  call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
  callback: grpc.sendUnaryData<GrpcResponse>,
  handler: (
    req: TReq,
  ) => Promise<TRes | Partial<TRes> | undefined | LogicResultResponsePayload>,
  options?: HandleGrpcCallOptions,
): Promise<void> {
  try {
    const reqData: TReq = call.request.data
      ? (JSON.parse(call.request.data) as TReq)
      : ({} as TReq);
    const result = await handler(reqData);

    if (result && typeof result === "object" && "_isLogicResult" in result) {
      callback(null, {
        ok: result.ok,
        code: result.code,
        data: result.data !== undefined ? JSON.stringify(result.data) : "null",
      });
      return;
    }

    callback(null, {
      ok: true,
      code: "OK",
      data: result !== undefined ? JSON.stringify(result) : "null",
    });
  } catch (error) {
    if (
      error instanceof AppError &&
      !(error instanceof RepositoryError) &&
      error.code !== ErrorCode.INTERNAL_ERROR
    ) {
      callback(null, {
        ok: false,
        code: error.code,
        data: JSON.stringify({
          name: error.name,
          message: error.message,
          details: error.details,
        }),
      });
      return;
    }

    const mapped = options?.isGateway
      ? toGatewayGrpcError(error)
      : toGrpcError(error);
    callback(mapped as grpc.ServiceError);
  }
}

/**
 * LogicResult を gRPC エンベロープ直列化用ペイロードに変換する。
 */
export function formatLogicResult(result: {
  ok: boolean;
  code: string;
  data?: unknown;
}): LogicResultResponsePayload {
  return {
    _isLogicResult: true,
    ok: result.ok,
    code: result.code,
    data: result.data,
  };
}

/**
 * 必須フィールド検証（未指定時は ValidationError をスロー）
 */
export function requireField<T>(
  value: T | undefined | null,
  fieldName: string,
): T {
  if (value === undefined || value === null || value === "") {
    throw new ValidationError(`Missing required field: "${fieldName}"`);
  }
  return value;
}

/**
 * gRPC ワイヤレベル入力検証ヘルパー（不正値時は INVALID_ARGUMENT ステータスを返す GrpcError をスロー）
 */
export function requireString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new GrpcError(
      status.INVALID_ARGUMENT,
      `${name} must be a non-empty string`,
    );
  }
  return value;
}

export function requireNumber(value: unknown, name: string): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new GrpcError(
      status.INVALID_ARGUMENT,
      `${name} must be a valid number`,
    );
  }
  return value;
}

export function requireNumericId(value: unknown, name: string): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  throw new GrpcError(
    status.INVALID_ARGUMENT,
    `${name} must be a valid numeric ID`,
  );
}

export function requireArray<T>(value: unknown, name: string): T[] {
  if (!Array.isArray(value)) {
    throw new GrpcError(status.INVALID_ARGUMENT, `${name} must be an array`);
  }
  return value as T[];
}
