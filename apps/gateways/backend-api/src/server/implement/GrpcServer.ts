import "reflect-metadata";
import {
  BaseGrpcServer,
  type GrpcServiceRegistration,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IAuthHandler } from "../../handler/interfaces/IAuthHandler.ts";
import type { IFeatureHandler } from "../../handler/interfaces/IFeatureHandler.ts";
import type { IIdentityHandler } from "../../handler/interfaces/IIdentityHandler.ts";
import type { IUtilityHandler } from "../../handler/interfaces/IUtilityHandler.ts";
import { HandlerTypes } from "../../infrastructure/config/DIContainerTypes.ts";

function defineRegistration<THandler extends object>(
  reg: GrpcServiceRegistration<THandler>,
): GrpcServiceRegistration {
  return reg as unknown as GrpcServiceRegistration;
}

@injectable()
export class GrpcServer extends BaseGrpcServer {
  @inject(HandlerTypes.UtilityHandler)
  private readonly utilityHandler!: IUtilityHandler;

  @inject(HandlerTypes.FeatureHandler)
  private readonly featureHandler!: IFeatureHandler;

  @inject(HandlerTypes.IdentityHandler)
  private readonly identityHandler!: IIdentityHandler;

  @inject(HandlerTypes.AuthHandler)
  private readonly authHandler!: IAuthHandler;

  protected get serverName(): string {
    return "backend-api";
  }

  protected getRegistrations(): GrpcServiceRegistration[] {
    const registrations: GrpcServiceRegistration[] = [
      defineRegistration({
        protoFile: "utility",
        packageName: "mtg_card_stock.utility",
        serviceName: "UtilityService",
        handler: this.utilityHandler,
        rpcMethodMap: this.utilityHandler.getRpcMap(),
      }),
      defineRegistration({
        protoFile: "feature",
        packageName: "mtg_card_stock.feature",
        serviceName: "FeatureService",
        handler: this.featureHandler,
        rpcMethodMap: this.featureHandler.getRpcMap(),
      }),
      defineRegistration({
        protoFile: "identity",
        packageName: "mtg_card_stock.identity",
        serviceName: "IdentityService",
        handler: this.identityHandler,
        rpcMethodMap: this.identityHandler.getRpcMap(),
      }),
      defineRegistration({
        protoFile: "auth",
        packageName: "mtg_card_stock.auth",
        serviceName: "AuthService",
        handler: this.authHandler,
        rpcMethodMap: this.authHandler.getRpcMap(),
      }),
    ];

    return registrations;
  }
}
