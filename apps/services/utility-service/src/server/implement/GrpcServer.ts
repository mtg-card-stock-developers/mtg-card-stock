import "reflect-metadata";
import {
  BaseGrpcServer,
  type GrpcServiceRegistration,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IUtilityHandler } from "../../handler/interfaces/IUtilityHandler.ts";
import { HandlerTypes } from "../../infrastructure/config/DIContainerTypes.ts";

@injectable()
export class GrpcServer extends BaseGrpcServer {
  @inject(HandlerTypes.UtilityHandler)
  private readonly handler!: IUtilityHandler;

  protected get serverName(): string {
    return "utility-service";
  }

  protected getRegistrations(): GrpcServiceRegistration[] {
    const registration: GrpcServiceRegistration<IUtilityHandler> = {
      protoFile: "utility.proto",
      packageName: "mtg_card_stock.utility",
      serviceName: "UtilityService",
      handler: this.handler,
      rpcMethodMap: {
        Waiwai: "waiwai",
      },
    };
    return [registration as unknown as GrpcServiceRegistration];
  }
}
