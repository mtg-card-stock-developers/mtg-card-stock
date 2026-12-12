import "reflect-metadata";
import {
  BaseGrpcClient,
  type GrpcClientConnectionOptions,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { CommonTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type {
  GrpcConfig,
  ServerConfig,
} from "../../infrastructure/config/Loaders.ts";
import type { IUtilityServiceClient } from "../interfaces/IUtilityServiceClient.ts";

@injectable()
export class UtilityServiceClient
  extends BaseGrpcClient
  implements IUtilityServiceClient
{
  @inject(CommonTypes.ServerConfig)
  private readonly config!: ServerConfig & GrpcConfig;

  protected getConnectionOptions(): GrpcClientConnectionOptions {
    return {
      protoFile: "utility",
      packageName: "mtg_card_stock.utility",
      serviceName: "UtilityService",
      targetUrl: this.config.utilityServiceUrl,
      useTls: this.config.useTls,
    };
  }

  async waiwai(): Promise<string> {
    const res = await this.callUnary<
      Record<string, never>,
      { message?: string }
    >("Waiwai", {});
    return res.message ?? "";
  }
}
