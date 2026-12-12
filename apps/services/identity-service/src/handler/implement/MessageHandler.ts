import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type { MessageDto } from "@mtg-card-stock/core/entities/dto";
import {
  MessageChannelId,
  MessageClientId,
  MessageClientType,
  MessageCommunityId,
  MessageUserId,
} from "@mtg-card-stock/core/entities/vo";
import {
  handleGrpcCall,
  requireArray,
  requireNumber,
  requireNumericId,
  requireString,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IMessageLogic } from "../../logic/interfaces/IMessageLogic.ts";
import type {
  BoolResponse,
  DeleteByCommunityIdRequest,
  GrpcRequest,
  GrpcResponse,
  MessageBulkCreateRequest,
  MessageDeleteByCommunityIdAndClientIdRequest,
  MessageEntry,
  MessageFindOrCreateRequest,
  MessageGetIdRequest,
  MessageIdResponse,
  OptionalMessageIdResponse,
} from "../grpcTypes.ts";
import type { IMessageHandler } from "../interfaces/IMessageHandler.ts";

@injectable()
export class MessageHandler implements IMessageHandler {
  @inject(LogicTypes.MessageLogic)
  private readonly messageLogic!: IMessageLogic;

  async messageBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<MessageBulkCreateRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const entries = requireArray<MessageEntry>(req.messages, "messages");
        const dtos: MessageDto[] = entries.map((e) => ({
          clientType: new MessageClientType(
            requireNumber(e.client_type, "messages[].client_type"),
          ),
          clientId: new MessageClientId(
            BigInt(requireString(e.client_id, "messages[].client_id")),
          ),
          communityId: new MessageCommunityId(
            requireNumber(e.community_id, "messages[].community_id"),
          ),
          userId: new MessageUserId(
            requireNumericId(e.user_id, "messages[].user_id"),
          ),
          channelId: new MessageChannelId(
            requireNumericId(e.channel_id, "messages[].channel_id"),
          ),
        }));
        await this.messageLogic.bulkCreate(dtos);
        return { success: true };
      },
    );
  }

  async messageFindOrCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<MessageFindOrCreateRequest, MessageIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: MessageDto = {
          clientType: new MessageClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new MessageClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
          communityId: new MessageCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
          userId: new MessageUserId(requireNumericId(req.user_id, "user_id")),
          channelId: new MessageChannelId(
            requireNumericId(req.channel_id, "channel_id"),
          ),
        };
        const id = await this.messageLogic.findOrCreate(dto);
        return { id: id.getValue() };
      },
    );
  }

  async messageGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<MessageGetIdRequest, OptionalMessageIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: MessageDto = {
          clientType: new MessageClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new MessageClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
          communityId: new MessageCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
          userId: new MessageUserId(requireNumericId(req.user_id, "user_id")),
          channelId: new MessageChannelId(
            requireNumericId(req.channel_id, "channel_id"),
          ),
        };
        const id = await this.messageLogic.getId(dto);
        return { id: id?.getValue() ?? null };
      },
    );
  }

  async messageDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      MessageDeleteByCommunityIdAndClientIdRequest,
      BoolResponse
    >(call, callback, async (req) => {
      const success = await this.messageLogic.deleteByCommunityIdAndClientId(
        new MessageCommunityId(requireNumber(req.community_id, "community_id")),
        new MessageClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { success };
    });
  }

  async messageDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<DeleteByCommunityIdRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const success = await this.messageLogic.deleteByCommunityId(
          new MessageCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
        );
        return { success };
      },
    );
  }
}
