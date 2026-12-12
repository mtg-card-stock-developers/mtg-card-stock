import * as grpc from "@grpc/grpc-js";
import {
  AlreadyExistsError,
  AppError,
  ErrorCode,
  ExternalServiceError,
  NotFoundError,
  PermissionDeniedError,
  RepositoryError,
  ValidationError,
} from "@mtg-card-stock/core/errors";

const { status } = grpc;

export class GrpcError extends Error {
  constructor(
    public readonly code: number,
    message: string,
  ) {
    super(message);
    this.name = "GrpcError";
  }
}

export function formatAppErrorMessage(error: AppError): string {
  const base = `[${error.name}:${error.code}] ${error.message}`;
  return error.details
    ? `${base} - Details: ${JSON.stringify(error.details)}`
    : base;
}

/**
 * マイクロサービス側の例外を gRPC ステータスエラー構造へ変換する。
 */
export function toGrpcError(error: unknown): {
  code: number;
  message: string;
} {
  if (error instanceof ValidationError) {
    return {
      code: status.INVALID_ARGUMENT,
      message: formatAppErrorMessage(error),
    };
  }
  if (error instanceof NotFoundError) {
    return {
      code: status.NOT_FOUND,
      message: formatAppErrorMessage(error),
    };
  }
  if (error instanceof AlreadyExistsError) {
    return {
      code: status.ALREADY_EXISTS,
      message: formatAppErrorMessage(error),
    };
  }
  if (error instanceof PermissionDeniedError) {
    return {
      code: status.PERMISSION_DENIED,
      message: formatAppErrorMessage(error),
    };
  }
  if (
    error instanceof ExternalServiceError ||
    (error instanceof AppError && error.code === ErrorCode.API_UNAVAILABLE)
  ) {
    return {
      code: status.UNAVAILABLE,
      message: formatAppErrorMessage(error),
    };
  }
  if (error instanceof RepositoryError) {
    return {
      code: status.INTERNAL,
      message: formatAppErrorMessage(error),
    };
  }
  if (error instanceof AppError) {
    const mappedCode =
      error.code === ErrorCode.NOT_FOUND
        ? status.NOT_FOUND
        : error.code === ErrorCode.VALIDATION_ERROR
          ? status.INVALID_ARGUMENT
          : error.code === ErrorCode.ALREADY_EXISTS
            ? status.ALREADY_EXISTS
            : error.code === ErrorCode.PERMISSION_DENIED
              ? status.PERMISSION_DENIED
              : status.INTERNAL;
    return {
      code: mappedCode,
      message: formatAppErrorMessage(error),
    };
  }
  if (
    error instanceof Error &&
    "code" in error &&
    typeof (error as Record<string, unknown>).code === "number"
  ) {
    return {
      code: (error as { code: number }).code,
      message: error.message,
    };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { code: status.UNKNOWN, message };
}

/**
 * BFF Gateway 用のエラー変換（上流 gRPC ステータスはそのまま透過し、予期しない例外は INTERNAL とする）。
 */
export function toGatewayGrpcError(error: unknown): {
  code: number;
  message: string;
} {
  if (
    error instanceof Error &&
    "code" in error &&
    typeof (error as Record<string, unknown>).code === "number"
  ) {
    return {
      code: (error as grpc.ServiceError).code,
      message: error.message,
    };
  }
  if (error instanceof AppError) {
    return {
      code: status.INTERNAL,
      message: formatAppErrorMessage(error),
    };
  }
  const message = error instanceof Error ? error.message : String(error);
  return { code: status.INTERNAL, message };
}

/**
 * Server Streaming RPC の `call.destroy()` 用に `grpc.ServiceError` 互換の Error を生成する。
 */
export function toGrpcServiceError(error: unknown): grpc.ServiceError {
  const mapped = toGrpcError(error);
  return Object.assign(new Error(mapped.message), {
    code: mapped.code,
    details: mapped.message,
    metadata: new grpc.Metadata(),
  }) as grpc.ServiceError;
}

/**
 * GrpcResponse(ok: false) エンベロープから元の AppError サブクラスを復元する。
 */
export function restoreAppErrorFromResult(response: {
  ok: boolean;
  code: string;
  data?: string;
}): unknown {
  if (response.data) {
    try {
      const errorData = JSON.parse(response.data) as {
        name?: string;
        message?: string;
        details?: unknown;
      };
      const message = errorData.message ?? `[${response.code}] Backend error.`;
      const details = errorData.details;

      switch (errorData.name) {
        case "ValidationError":
          return new ValidationError(message, details);
        case "NotFoundError":
          return new NotFoundError(message, details);
        case "AlreadyExistsError":
          return new AlreadyExistsError(message, details);
        case "PermissionDeniedError":
          return new PermissionDeniedError(message, details);
        case "ExternalServiceError":
          return new ExternalServiceError(message, details);
        case "RepositoryError":
          return new RepositoryError(message, details);
        default:
          if (errorData.name?.endsWith("Error")) {
            return new AppError(response.code as ErrorCode, message, details);
          }
      }
    } catch {
      // JSON パース不可時はフォールバックエラーを返す
    }
  }
  return new Error(`[${response.code}] Backend error.`);
}
