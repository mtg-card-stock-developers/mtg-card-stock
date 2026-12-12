import "reflect-metadata";
import {
  BaseGrpcServer,
  type GrpcServiceRegistration,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IFeatureHandler } from "../../handler/interfaces/IFeatureHandler.ts";
import { HandlerTypes } from "../../infrastructure/config/DIContainerTypes.ts";

@injectable()
export class GrpcServer extends BaseGrpcServer {
  @inject(HandlerTypes.FeatureHandler)
  private readonly handler!: IFeatureHandler;

  protected get serverName(): string {
    return "feature-service";
  }

  protected getRegistrations(): GrpcServiceRegistration[] {
    const registration: GrpcServiceRegistration<IFeatureHandler> = {
      protoFile: "feature.proto",
      packageName: "mtg_card_stock.feature",
      serviceName: "FeatureService",
      handler: this.handler,
      rpcMethodMap: {
        GetEnabledFeatures: "getEnabledFeatures",
        SetFeatureToggle: "setFeatureToggle",
        GetAllBotFeatures: "getAllBotFeatures",
      },
    };
    return [registration as unknown as GrpcServiceRegistration];
  }
}
