import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
import { handleGrpcCall } from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IUtilityServiceClient } from "../../client/interfaces/IUtilityServiceClient.ts";
import { ClientTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IUtilityHandler } from "../interfaces/IUtilityHandler.ts";

const GATEWAY_OPTS = { isGateway: true } as const;

@injectable()
export class UtilityHandler implements IUtilityHandler {
  @inject(ClientTypes.UtilityServiceClient)
  private readonly utilityServiceClient!: IUtilityServiceClient;

  async waiwai(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<Record<string, never>, { message: string }>(
      call,
      callback,
      async (_req) => {
        const result = await this.utilityServiceClient.waiwai();
        return { message: result };
      },
      GATEWAY_OPTS,
    );
  }

  getRpcMap(): Record<string, keyof IUtilityHandler> {
    return {
      Waiwai: "waiwai",
    };
  }
}
