import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import { inject, injectable } from "inversify";
import { HandlerTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { GrpcRequest, GrpcResponse } from "../grpcTypes.ts";
import type { IChannelHandler } from "../interfaces/IChannelHandler.ts";
import type { ICommunityHandler } from "../interfaces/ICommunityHandler.ts";
import type { IIdentityHandler } from "../interfaces/IIdentityHandler.ts";
import type { IMessageHandler } from "../interfaces/IMessageHandler.ts";
import type { IRoleHandler } from "../interfaces/IRoleHandler.ts";
import type { IUserHandler } from "../interfaces/IUserHandler.ts";

/**
 * 各エンティティ Handler に委譲するファサード。
 * GrpcServer との後方互換を維持するために IIdentityHandler を実装する。
 */
@injectable()
export class IdentityHandler implements IIdentityHandler {
  @inject(HandlerTypes.CommunityHandler)
  private readonly communityHandler!: ICommunityHandler;

  @inject(HandlerTypes.ChannelHandler)
  private readonly channelHandler!: IChannelHandler;

  @inject(HandlerTypes.RoleHandler)
  private readonly roleHandler!: IRoleHandler;

  @inject(HandlerTypes.UserHandler)
  private readonly userHandler!: IUserHandler;

  @inject(HandlerTypes.MessageHandler)
  private readonly messageHandler!: IMessageHandler;

  // ----------------------------------------------------------------
  // Community — 委譲
  // ----------------------------------------------------------------

  communityCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.communityHandler.communityCreate(call, callback);
  }

  communityDelete(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.communityHandler.communityDelete(call, callback);
  }

  communityGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.communityHandler.communityGetId(call, callback);
  }

  communityFindClientIdsNotIn(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.communityHandler.communityFindClientIdsNotIn(call, callback);
  }

  // ----------------------------------------------------------------
  // Channel — 委譲
  // ----------------------------------------------------------------

  channelBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.channelHandler.channelBulkCreate(call, callback);
  }

  channelGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.channelHandler.channelGetId(call, callback);
  }

  channelGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.channelHandler.channelGetIdByCommunityIdAndClientId(
      call,
      callback,
    );
  }

  async channelDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    await this.channelHandler.channelDeleteByCommunityIdAndClientId(
      call,
      callback,
    );
  }

  channelDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.channelHandler.channelDeleteByCommunityId(call, callback);
  }

  // ----------------------------------------------------------------
  // Role — 委譲
  // ----------------------------------------------------------------

  roleBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.roleHandler.roleBulkCreate(call, callback);
  }

  roleGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.roleHandler.roleGetId(call, callback);
  }

  roleGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.roleHandler.roleGetIdByCommunityIdAndClientId(call, callback);
  }

  async roleDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    await this.roleHandler.roleDeleteByCommunityIdAndClientId(call, callback);
  }

  roleDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.roleHandler.roleDeleteByCommunityId(call, callback);
  }

  // ----------------------------------------------------------------
  // User — 委譲
  // ----------------------------------------------------------------

  userBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.userHandler.userBulkCreate(call, callback);
  }

  userGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.userHandler.userGetId(call, callback);
  }

  userGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.userHandler.userGetIdByCommunityIdAndClientId(call, callback);
  }

  async userDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    await this.userHandler.userDeleteByCommunityIdAndClientId(call, callback);
  }

  userDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.userHandler.userDeleteByCommunityId(call, callback);
  }

  // ----------------------------------------------------------------
  // Message — 委譲
  // ----------------------------------------------------------------

  messageBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.messageHandler.messageBulkCreate(call, callback);
  }

  messageFindOrCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.messageHandler.messageFindOrCreate(call, callback);
  }

  messageGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.messageHandler.messageGetId(call, callback);
  }

  async messageDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    await this.messageHandler.messageDeleteByCommunityIdAndClientId(
      call,
      callback,
    );
  }

  messageDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return this.messageHandler.messageDeleteByCommunityId(call, callback);
  }
}
