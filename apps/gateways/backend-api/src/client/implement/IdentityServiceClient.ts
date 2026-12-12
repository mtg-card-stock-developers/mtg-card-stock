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
import type {
  ChannelEntry,
  IIdentityServiceClient,
  MessageEntry,
  RoleEntry,
  UserEntry,
} from "../interfaces/IIdentityServiceClient.ts";

@injectable()
export class IdentityServiceClient
  extends BaseGrpcClient
  implements IIdentityServiceClient
{
  @inject(CommonTypes.ServerConfig)
  private readonly config!: ServerConfig & GrpcConfig;

  protected getConnectionOptions(): GrpcClientConnectionOptions {
    return {
      protoFile: "identity",
      packageName: "mtg_card_stock.identity",
      serviceName: "IdentityService",
      targetUrl: this.config.identityServiceUrl,
      useTls: this.config.useTls,
    };
  }

  // ----------------------------------------------------------------
  // Community
  // ----------------------------------------------------------------

  async communityCreate(clientType: number, clientId: bigint): Promise<bigint> {
    const res = await this.callUnary<object, { id: string }>(
      "CommunityCreate",
      {
        client_type: clientType,
        client_id: String(clientId),
      },
    );
    return BigInt(res.id);
  }

  async communityDelete(
    clientType: number,
    clientId: bigint,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "CommunityDelete",
      { client_type: clientType, client_id: String(clientId) },
    );
    return res.success;
  }

  async communityGetId(
    clientType: number,
    clientId: bigint,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>(
      "CommunityGetId",
      {
        client_type: clientType,
        client_id: String(clientId),
      },
    );
    return res.id != null ? BigInt(res.id) : null;
  }

  async communityFindClientIdsNotIn(
    clientType: number,
    clientId: bigint,
  ): Promise<bigint[]> {
    const res = await this.callUnary<object, { client_ids: string[] }>(
      "CommunityFindClientIdsNotIn",
      { client_type: clientType, client_id: String(clientId) },
    );
    return (res.client_ids ?? []).map(BigInt);
  }

  // ----------------------------------------------------------------
  // Channel
  // ----------------------------------------------------------------

  async channelBulkCreate(channels: ChannelEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "ChannelBulkCreate",
      {
        channels: channels.map((c) => ({
          client_type: c.clientType,
          client_id: String(c.clientId),
          community_id: Number(c.communityId),
          channel_type: c.channelType,
        })),
      },
    );
    return res.success;
  }

  async channelGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    channelType: number,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>("ChannelGetId", {
      client_type: clientType,
      client_id: String(clientId),
      community_id: Number(communityId),
      channel_type: channelType,
    });
    return res.id != null ? BigInt(res.id) : null;
  }

  async channelGetIdByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>(
      "ChannelGetIdByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.id != null ? BigInt(res.id) : null;
  }

  async channelDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "ChannelDeleteByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.success;
  }

  async channelDeleteByCommunityId(communityId: bigint): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "ChannelDeleteByCommunityId",
      { community_id: Number(communityId) },
    );
    return res.success;
  }

  // ----------------------------------------------------------------
  // Role
  // ----------------------------------------------------------------

  async roleBulkCreate(roles: RoleEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "RoleBulkCreate",
      {
        roles: roles.map((r) => ({
          client_type: r.clientType,
          client_id: String(r.clientId),
          community_id: Number(r.communityId),
          role_type: r.roleType,
        })),
      },
    );
    return res.success;
  }

  async roleGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    roleType: number,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>("RoleGetId", {
      client_type: clientType,
      client_id: String(clientId),
      community_id: Number(communityId),
      role_type: roleType,
    });
    return res.id != null ? BigInt(res.id) : null;
  }

  async roleGetIdByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>(
      "RoleGetIdByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.id != null ? BigInt(res.id) : null;
  }

  async roleDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "RoleDeleteByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.success;
  }

  async roleDeleteByCommunityId(communityId: bigint): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "RoleDeleteByCommunityId",
      { community_id: Number(communityId) },
    );
    return res.success;
  }

  // ----------------------------------------------------------------
  // User
  // ----------------------------------------------------------------

  async userBulkCreate(users: UserEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "UserBulkCreate",
      {
        users: users.map((u) => ({
          client_type: u.clientType,
          client_id: String(u.clientId),
          user_type: u.userType,
          community_id: Number(u.communityId),
        })),
      },
    );
    return res.success;
  }

  async userGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>("UserGetId", {
      client_type: clientType,
      client_id: String(clientId),
      community_id: Number(communityId),
    });
    return res.id != null ? BigInt(res.id) : null;
  }

  async userGetIdByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>(
      "UserGetIdByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.id != null ? BigInt(res.id) : null;
  }

  async userDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "UserDeleteByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.success;
  }

  async userDeleteByCommunityId(communityId: bigint): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "UserDeleteByCommunityId",
      { community_id: Number(communityId) },
    );
    return res.success;
  }

  // ----------------------------------------------------------------
  // Message
  // ----------------------------------------------------------------

  async messageBulkCreate(messages: MessageEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "MessageBulkCreate",
      {
        messages: messages.map((m) => ({
          client_type: m.clientType,
          client_id: String(m.clientId),
          community_id: Number(m.communityId),
          user_id: String(m.userId),
          channel_id: String(m.channelId),
        })),
      },
    );
    return res.success;
  }

  async messageFindOrCreate(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    userId: bigint,
    channelId: bigint,
  ): Promise<bigint> {
    const res = await this.callUnary<object, { id: string }>(
      "MessageFindOrCreate",
      {
        client_type: clientType,
        client_id: String(clientId),
        community_id: Number(communityId),
        user_id: String(userId),
        channel_id: String(channelId),
      },
    );
    return BigInt(res.id);
  }

  async messageGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    userId: bigint,
    channelId: bigint,
  ): Promise<bigint | null> {
    const res = await this.callUnary<object, { id?: string }>("MessageGetId", {
      client_type: clientType,
      client_id: String(clientId),
      community_id: Number(communityId),
      user_id: String(userId),
      channel_id: String(channelId),
    });
    return res.id != null ? BigInt(res.id) : null;
  }

  async messageDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "MessageDeleteByCommunityIdAndClientId",
      { community_id: Number(communityId), client_id: String(clientId) },
    );
    return res.success;
  }

  async messageDeleteByCommunityId(communityId: bigint): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      "MessageDeleteByCommunityId",
      { community_id: Number(communityId) },
    );
    return res.success;
  }
}
