import "reflect-metadata";
import {
  BaseGrpcServer,
  type GrpcServiceRegistration,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IAuthHandler } from "../../handler/interfaces/IAuthHandler.ts";
import { HandlerTypes } from "../../infrastructure/config/DIContainerTypes.ts";

@injectable()
export class GrpcServer extends BaseGrpcServer {
  @inject(HandlerTypes.AuthHandler)
  private readonly handler!: IAuthHandler;

  protected get serverName(): string {
    return "auth-service";
  }

  protected getRegistrations(): GrpcServiceRegistration[] {
    const registration: GrpcServiceRegistration<IAuthHandler> = {
      protoFile: "auth.proto",
      packageName: "mtg_card_stock.auth",
      serviceName: "AuthService",
      handler: this.handler,
      rpcMethodMap: {
        CheckCustomRolePermission: "checkCustomRolePermission",
        CheckPredefinedRolePermission: "checkPredefinedRolePermission",
        GetPredefinedRoles: "getPredefinedRoles",
        GetPredefinedRole: "getPredefinedRole",
        GetCustomRoles: "getCustomRoles",
        GetCustomRole: "getCustomRole",
        CreateCustomRole: "createCustomRole",
        DeleteCustomRole: "deleteCustomRole",
        GetCustomRolePermissions: "getCustomRolePermissions",
        UpdateCustomRolePermission: "updateCustomRolePermission",
        BindCustomRole: "bindCustomRole",
        UnbindCustomRole: "unbindCustomRole",
        BindPredefinedRole: "bindPredefinedRole",
        UnbindPredefinedRole: "unbindPredefinedRole",
        GetBoundCustomRole: "getBoundCustomRole",
        GetBoundPredefinedRole: "getBoundPredefinedRole",
      },
    };
    return [registration as unknown as GrpcServiceRegistration];
  }
}
