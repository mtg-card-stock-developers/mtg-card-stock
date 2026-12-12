import type * as grpc from "@grpc/grpc-js";
import type { GrpcRequest, GrpcResponse } from "../grpcTypes.ts";

// ── ハンドラインターフェース ───────────────────────────────────

export interface IFeatureHandler {
  getEnabledFeatures(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  setFeatureToggle(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  getAllBotFeatures(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
}
