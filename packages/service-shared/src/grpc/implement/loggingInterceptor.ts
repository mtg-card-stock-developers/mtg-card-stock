import * as grpc from "@grpc/grpc-js";
import { context, trace } from "@opentelemetry/api";
import type { ILoggingInterceptorFactory } from "../interfaces/ILoggingInterceptor.js";

/**
 * gRPC サーバーインターセプターを生成する。
 * OpenTelemetry TraceID とともに開始・完了・失敗および所要時間 (ms) を構造化ログへ記録する。
 */
export const createLoggingInterceptor: ILoggingInterceptorFactory = (
  logger,
) => {
  return (methodDescriptor, call) => {
    const method = methodDescriptor.path;
    const startTime = Date.now();
    const span = trace.getSpan(context.active());
    const traceId = span?.spanContext().traceId;

    logger.info({ method, traceId }, "gRPC request started");

    const responder: grpc.Responder = {
      sendStatus: (status, next) => {
        const durationMs = Date.now() - startTime;
        const logData = {
          method,
          traceId,
          durationMs,
          code: status.code,
        };

        if (status.code === grpc.status.OK) {
          logger.info(logData, "gRPC request completed");
        } else {
          logger.warn(
            { ...logData, details: status.details },
            "gRPC request failed",
          );
        }

        next(status);
      },
    };

    return new grpc.ServerInterceptingCall(call, responder);
  };
};
