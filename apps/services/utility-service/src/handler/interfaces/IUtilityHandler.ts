import type * as grpc from "@grpc/grpc-js";
import type { GrpcRequest, GrpcResponse } from "../grpcTypes.ts";

export interface IUtilityHandler {
  waiwai(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
}
