import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
import { handleGrpcCall } from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IIdentityServiceClient } from "../../client/interfaces/IIdentityServiceClient.ts";
import { ClientTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IIdentityHandler } from "../interfaces/IIdentityHandler.ts";

const GATEWAY_OPTS = { isGateway: true } as const;

@injectable()
export class IdentityHandler implements IIdentityHandler {
  @inject(ClientTypes.IdentityServiceClient)
  private readonly identityServiceClient!: IIdentityServiceClient;

  // ----------------------------------------------------------------
  // Community
  // ----------------------------------------------------------------

  async communityCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { client_type: number; client_id: string },
      { id: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id } = req;
        const id = await this.identityServiceClient.communityCreate(
          client_type,
          BigInt(client_id),
        );
        return { id: String(id) };
      },
      GATEWAY_OPTS,
    );
  }

  async communityDelete(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { client_type: number; client_id: string },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id } = req;
        const success = await this.identityServiceClient.communityDelete(
          client_type,
          BigInt(client_id),
        );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async communityGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { client_type: number; client_id: string },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id } = req;
        const id = await this.identityServiceClient.communityGetId(
          client_type,
          BigInt(client_id),
        );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async communityFindClientIdsNotIn(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { client_type: number; client_id: string },
      { client_ids: string[] }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id } = req;
        const ids =
          await this.identityServiceClient.communityFindClientIdsNotIn(
            client_type,
            BigInt(client_id),
          );
        return { client_ids: ids.map(String) };
      },
      GATEWAY_OPTS,
    );
  }

  // ----------------------------------------------------------------
  // Channel
  // ----------------------------------------------------------------

  async channelBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        channels: {
          client_type: number;
          client_id: string;
          community_id: string;
          channel_type: number;
        }[];
      },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const channels = (req.channels ?? []).map((c) => ({
          clientType: c.client_type,
          clientId: BigInt(c.client_id),
          communityId: BigInt(c.community_id),
          channelType: c.channel_type,
        }));
        const success =
          await this.identityServiceClient.channelBulkCreate(channels);
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async channelGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        client_type: number;
        client_id: string;
        community_id: string;
        channel_type: number;
      },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id, community_id, channel_type } = req;
        const id = await this.identityServiceClient.channelGetId(
          client_type,
          BigInt(client_id),
          BigInt(community_id),
          channel_type,
        );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async channelGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const id =
          await this.identityServiceClient.channelGetIdByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async channelDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const success =
          await this.identityServiceClient.channelDeleteByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async channelDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<{ community_id: string }, { success: boolean }>(
      call,
      callback,
      async (req) => {
        const success =
          await this.identityServiceClient.channelDeleteByCommunityId(
            BigInt(req.community_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  // ----------------------------------------------------------------
  // Role
  // ----------------------------------------------------------------

  async roleBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        roles: {
          client_type: number;
          client_id: string;
          community_id: string;
          role_type: number;
        }[];
      },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const roles = (req.roles ?? []).map((r) => ({
          clientType: r.client_type,
          clientId: BigInt(r.client_id),
          communityId: BigInt(r.community_id),
          roleType: r.role_type,
        }));
        const success = await this.identityServiceClient.roleBulkCreate(roles);
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async roleGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        client_type: number;
        client_id: string;
        community_id: string;
        role_type: number;
      },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id, community_id, role_type } = req;
        const id = await this.identityServiceClient.roleGetId(
          client_type,
          BigInt(client_id),
          BigInt(community_id),
          role_type,
        );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async roleGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const id =
          await this.identityServiceClient.roleGetIdByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async roleDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const success =
          await this.identityServiceClient.roleDeleteByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async roleDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<{ community_id: string }, { success: boolean }>(
      call,
      callback,
      async (req) => {
        const success =
          await this.identityServiceClient.roleDeleteByCommunityId(
            BigInt(req.community_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  // ----------------------------------------------------------------
  // User
  // ----------------------------------------------------------------

  async userBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        users: {
          client_type: number;
          client_id: string;
          user_type: number;
          community_id: string;
        }[];
      },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const users = (req.users ?? []).map((u) => ({
          clientType: u.client_type,
          clientId: BigInt(u.client_id),
          userType: u.user_type,
          communityId: BigInt(u.community_id),
        }));
        const success = await this.identityServiceClient.userBulkCreate(users);
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async userGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { client_type: number; client_id: string; community_id: string },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id, community_id } = req;
        const id = await this.identityServiceClient.userGetId(
          client_type,
          BigInt(client_id),
          BigInt(community_id),
        );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async userGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const id =
          await this.identityServiceClient.userGetIdByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async userDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const success =
          await this.identityServiceClient.userDeleteByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async userDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<{ community_id: string }, { success: boolean }>(
      call,
      callback,
      async (req) => {
        const success =
          await this.identityServiceClient.userDeleteByCommunityId(
            BigInt(req.community_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  // ----------------------------------------------------------------
  // Message
  // ----------------------------------------------------------------

  async messageBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        messages: {
          client_type: number;
          client_id: string;
          community_id: string;
          user_id: string;
          channel_id: string;
        }[];
      },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const messages = (req.messages ?? []).map((m) => ({
          clientType: m.client_type,
          clientId: BigInt(m.client_id),
          communityId: BigInt(m.community_id),
          userId: BigInt(m.user_id),
          channelId: BigInt(m.channel_id),
        }));
        const success =
          await this.identityServiceClient.messageBulkCreate(messages);
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async messageFindOrCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        client_type: number;
        client_id: string;
        community_id: string;
        user_id: string;
        channel_id: string;
      },
      { id: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id, community_id, user_id, channel_id } =
          req;
        const id = await this.identityServiceClient.messageFindOrCreate(
          client_type,
          BigInt(client_id),
          BigInt(community_id),
          BigInt(user_id),
          BigInt(channel_id),
        );
        return { id: String(id) };
      },
      GATEWAY_OPTS,
    );
  }

  async messageGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        client_type: number;
        client_id: string;
        community_id: string;
        user_id: string;
        channel_id: string;
      },
      { id?: string }
    >(
      call,
      callback,
      async (req) => {
        const { client_type, client_id, community_id, user_id, channel_id } =
          req;
        const id = await this.identityServiceClient.messageGetId(
          client_type,
          BigInt(client_id),
          BigInt(community_id),
          BigInt(user_id),
          BigInt(channel_id),
        );
        return id != null ? { id: String(id) } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async messageDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; client_id: string },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const { community_id, client_id } = req;
        const success =
          await this.identityServiceClient.messageDeleteByCommunityIdAndClientId(
            BigInt(community_id),
            BigInt(client_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async messageDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<{ community_id: string }, { success: boolean }>(
      call,
      callback,
      async (req) => {
        const success =
          await this.identityServiceClient.messageDeleteByCommunityId(
            BigInt(req.community_id),
          );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  getRpcMap(): Record<string, keyof IIdentityHandler> {
    return {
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
      RoleDeleteByCommunityIdAndClientId: "roleDeleteByCommunityIdAndClientId",
      RoleDeleteByCommunityId: "roleDeleteByCommunityId",
      UserBulkCreate: "userBulkCreate",
      UserGetId: "userGetId",
      UserGetIdByCommunityIdAndClientId: "userGetIdByCommunityIdAndClientId",
      UserDeleteByCommunityIdAndClientId: "userDeleteByCommunityIdAndClientId",
      UserDeleteByCommunityId: "userDeleteByCommunityId",
      MessageBulkCreate: "messageBulkCreate",
      MessageFindOrCreate: "messageFindOrCreate",
      MessageGetId: "messageGetId",
      MessageDeleteByCommunityIdAndClientId:
        "messageDeleteByCommunityIdAndClientId",
      MessageDeleteByCommunityId: "messageDeleteByCommunityId",
    };
  }
}
