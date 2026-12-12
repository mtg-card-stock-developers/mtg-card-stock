import type * as grpc from "@grpc/grpc-js";
import type { Logger } from "pino";

export type ILoggingInterceptorFactory = (
  logger: Logger,
) => grpc.ServerInterceptor;
