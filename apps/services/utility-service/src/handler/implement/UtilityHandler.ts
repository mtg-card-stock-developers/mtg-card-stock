import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import { handleGrpcCall } from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IWaiwaiLogic } from "../../logic/interfaces/IWaiwaiLogic.ts";
import type {
  GrpcRequest,
  GrpcResponse,
  WaiwaiRequest,
  WaiwaiResponse,
} from "../grpcTypes.ts";
import type { IUtilityHandler } from "../interfaces/IUtilityHandler.ts";

@injectable()
export class UtilityHandler implements IUtilityHandler {
  @inject(LogicTypes.WaiwaiLogic)
  private readonly waiwaiLogic!: IWaiwaiLogic;

  async waiwai(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<WaiwaiRequest, WaiwaiResponse>(
      call,
      callback,
      async (_req) => {
        const result = this.waiwaiLogic.execute();
        return { message: result.message };
      },
    );
  }
}
