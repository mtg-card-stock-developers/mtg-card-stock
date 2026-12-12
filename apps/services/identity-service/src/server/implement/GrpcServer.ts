import "reflect-metadata";
import {
  BaseGrpcServer,
  type GrpcServiceRegistration,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IIdentityHandler } from "../../handler/interfaces/IIdentityHandler.ts";
import { HandlerTypes } from "../../infrastructure/config/DIContainerTypes.ts";

@injectable()
export class GrpcServer extends BaseGrpcServer {
  @inject(HandlerTypes.IdentityHandler)
  private readonly handler!: IIdentityHandler;

  protected get serverName(): string {
    return "identity-service";
  }

  protected getRegistrations(): GrpcServiceRegistration[] {
    const registration: GrpcServiceRegistration<IIdentityHandler> = {
      protoFile: "identity.proto",
      packageName: "mtg_card_stock.identity",
      serviceName: "IdentityService",
      handler: this.handler,
      rpcMethodMap: {
        CommunityCreate: "communityCreate",
        CommunityDelete: "communityDelete",
        CommunityGetId: "communityGetId",
        CommunityFindClientIdsNotIn: "communityFindClientIdsNotIn",
        ChannelBulkCreate: "channelBulkCreate",
        ChannelGetId: "channelGetId",
        ChannelGetIdByCommunityIdAndClientId:
          "channelGetIdByCommunityIdAndClientId",
        ChannelDeleteByCommunityIdAndClientId:
          "channelDeleteByCommunityIdAndClientId",
        ChannelDeleteByCommunityId: "channelDeleteByCommunityId",
        RoleBulkCreate: "roleBulkCreate",
        RoleGetId: "roleGetId",
        RoleGetIdByCommunityIdAndClientId: "roleGetIdByCommunityIdAndClientId",
        RoleDeleteByCommunityIdAndClientId:
          "roleDeleteByCommunityIdAndClientId",
        RoleDeleteByCommunityId: "roleDeleteByCommunityId",
        UserBulkCreate: "userBulkCreate",
        UserGetId: "userGetId",
        UserGetIdByCommunityIdAndClientId: "userGetIdByCommunityIdAndClientId",
        UserDeleteByCommunityIdAndClientId:
          "userDeleteByCommunityIdAndClientId",
        UserDeleteByCommunityId: "userDeleteByCommunityId",
        MessageBulkCreate: "messageBulkCreate",
        MessageFindOrCreate: "messageFindOrCreate",
        MessageGetId: "messageGetId",
        MessageDeleteByCommunityIdAndClientId:
          "messageDeleteByCommunityIdAndClientId",
        MessageDeleteByCommunityId: "messageDeleteByCommunityId",
      },
    };
    return [registration as unknown as GrpcServiceRegistration];
  }
}
