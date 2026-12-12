import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type { ChannelDto } from "@mtg-card-stock/core/entities/dto";
import {
  ChannelClientId,
  ChannelClientType,
  ChannelCommunityId,
  ChannelType,
} from "@mtg-card-stock/core/entities/vo";
import {
  handleGrpcCall,
  requireArray,
  requireNumber,
  requireString,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IChannelLogic } from "../../logic/interfaces/IChannelLogic.ts";
import type {
  BoolResponse,
  ChannelBulkCreateRequest,
  ChannelDeleteByCommunityIdAndClientIdRequest,
  ChannelEntry,
  ChannelGetIdByCommunityIdAndClientIdRequest,
  ChannelGetIdRequest,
  DeleteByCommunityIdRequest,
  GrpcRequest,
  GrpcResponse,
  OptionalChannelIdResponse,
} from "../grpcTypes.ts";
import type { IChannelHandler } from "../interfaces/IChannelHandler.ts";

@injectable()
export class ChannelHandler implements IChannelHandler {
  @inject(LogicTypes.ChannelLogic)
  private readonly channelLogic!: IChannelLogic;

  async channelBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<ChannelBulkCreateRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const entries = requireArray<ChannelEntry>(req.channels, "channels");
        const dtos: ChannelDto[] = entries.map((e) => ({
          clientType: new ChannelClientType(
            requireNumber(e.client_type, "channels[].client_type"),
          ),
          clientId: new ChannelClientId(
            BigInt(requireString(e.client_id, "channels[].client_id")),
          ),
          channelType: new ChannelType(
            requireNumber(e.channel_type, "channels[].channel_type"),
          ),
          communityId: new ChannelCommunityId(
            requireNumber(e.community_id, "channels[].community_id"),
          ),
        }));
        await this.channelLogic.bulkCreate(dtos);
        return { success: true };
      },
    );
  }

  async channelGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<ChannelGetIdRequest, OptionalChannelIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: ChannelDto = {
          clientType: new ChannelClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new ChannelClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
          channelType: new ChannelType(
            requireNumber(req.channel_type, "channel_type"),
          ),
          communityId: new ChannelCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
        };
        const id = await this.channelLogic.getId(dto);
        return { id: id?.getValue() ?? null };
      },
    );
  }

  async channelGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      ChannelGetIdByCommunityIdAndClientIdRequest,
      OptionalChannelIdResponse
    >(call, callback, async (req) => {
      const id = await this.channelLogic.getIdByCommunityIdAndClientId(
        new ChannelCommunityId(requireNumber(req.community_id, "community_id")),
        new ChannelClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { id: id?.getValue() ?? null };
    });
  }

  async channelDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      ChannelDeleteByCommunityIdAndClientIdRequest,
      BoolResponse
    >(call, callback, async (req) => {
      const success = await this.channelLogic.deleteByCommunityIdAndClientId(
        new ChannelCommunityId(requireNumber(req.community_id, "community_id")),
        new ChannelClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { success };
    });
  }

  async channelDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<DeleteByCommunityIdRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const success = await this.channelLogic.deleteByCommunityId(
          new ChannelCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
        );
        return { success };
      },
    );
  }
}
