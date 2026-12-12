import type * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";

// ----------------------------------------------------------------
// Shared request/response shapes (identity.proto 準拠)
// ----------------------------------------------------------------

interface CommunityCreateReq {
  client_type: number;
  client_id: string;
}
interface CommunityDeleteReq {
  client_type: number;
  client_id: string;
}
interface CommunityGetIdReq {
  client_type: number;
  client_id: string;
}
interface CommunityFindNotInReq {
  client_type: number;
  client_id: string;
}
interface ChannelBulkCreateReq {
  channels: {
    client_type: number;
    client_id: string;
    community_id: string;
    channel_type: number;
  }[];
}
interface ChannelGetIdReq {
  client_type: number;
  client_id: string;
  community_id: string;
  channel_type: number;
}
interface ChannelByCommunityAndClientReq {
  community_id: string;
  client_id: string;
}
interface DeleteByCommunityIdReq {
  community_id: string;
}
interface RoleBulkCreateReq {
  roles: {
    client_type: number;
    client_id: string;
    community_id: string;
    role_type: number;
  }[];
}
interface RoleGetIdReq {
  client_type: number;
  client_id: string;
  community_id: string;
  role_type: number;
}
interface RoleByCommunityAndClientReq {
  community_id: string;
  client_id: string;
}
interface UserBulkCreateReq {
  users: { client_type: number; client_id: string; community_id: string }[];
}
interface UserGetIdReq {
  client_type: number;
  client_id: string;
  community_id: string;
}
interface UserByCommunityAndClientReq {
  community_id: string;
  client_id: string;
}
interface MessageBulkCreateReq {
  messages: {
    client_type: number;
    client_id: string;
    community_id: string;
    user_id: string;
    channel_id: string;
  }[];
}
interface MessageFindOrCreateReq {
  client_type: number;
  client_id: string;
  community_id: string;
  user_id: string;
  channel_id: string;
}
interface MessageGetIdReq {
  client_type: number;
  client_id: string;
  community_id: string;
  user_id: string;
  channel_id: string;
}

interface IdRes {
  id: string;
}
interface OptionalIdRes {
  id?: string;
}
interface BoolRes {
  success: boolean;
}
interface ClientIdsRes {
  client_ids: string[];
}

// ----------------------------------------------------------------
// IIdentityHandler
// ----------------------------------------------------------------

export interface IIdentityHandler {
  // ---- Community ----
  communityCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  communityDelete(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  communityGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  communityFindClientIdsNotIn(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  // ---- Channel ----
  channelBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  channelGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  channelGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  channelDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  channelDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  // ---- Role ----
  roleBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  roleGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  roleGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  roleDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  roleDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  // ---- User ----
  userBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  userGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  userGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  userDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  userDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  // ---- Message ----
  messageBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  messageFindOrCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  messageGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  messageDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;
  messageDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void>;

  getRpcMap(): Record<string, keyof IIdentityHandler>;
}
