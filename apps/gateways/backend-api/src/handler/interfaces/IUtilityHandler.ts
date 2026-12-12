import type * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";

export interface IUtilityHandler {
  waiwai(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  getRpcMap(): Record<string, keyof IUtilityHandler>;
}
