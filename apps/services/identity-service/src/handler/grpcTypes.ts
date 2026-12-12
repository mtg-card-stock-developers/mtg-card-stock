import type {
  ChannelId,
  ChannelType,
  CommunityClientId,
  CommunityClientType,
  CommunityId,
  MessageId,
  Primitive,
  RoleClientId,
  RoleClientType,
  RoleId,
  UserId,
} from "@mtg-card-stock/core/entities/vo";

export type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";

export interface BoolResponse {
  success: boolean;
}

export interface CommunityIdResponse {
  id: Primitive<CommunityId>;
}

export interface OptionalCommunityIdResponse {
  id?: Primitive<CommunityId> | null;
}

export interface ChannelIdResponse {
  id: Primitive<ChannelId>;
}

export interface OptionalChannelIdResponse {
  id?: Primitive<ChannelId> | null;
}

export interface RoleIdResponse {
  id: Primitive<RoleId>;
}

export interface OptionalRoleIdResponse {
  id?: Primitive<RoleId> | null;
}

export interface UserIdResponse {
  id: Primitive<UserId>;
}

export interface OptionalUserIdResponse {
  id?: Primitive<UserId> | null;
}

export interface MessageIdResponse {
  id: Primitive<MessageId>;
}

export interface OptionalMessageIdResponse {
  id?: Primitive<MessageId> | null;
}

export interface ClientIdsResponse {
  client_ids: string[];
}

export interface DeleteByCommunityIdRequest {
  community_id: Primitive<CommunityId>;
}

// ----------------------------------------------------------------
// Community
// ----------------------------------------------------------------

export interface CommunityCreateRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
}

export interface CommunityCreateResponse {
  id: Primitive<CommunityId>;
}

export interface CommunityDeleteRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
}

export interface CommunityGetIdRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
}

export interface CommunityFindClientIdsNotInRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
}

// ----------------------------------------------------------------
// Channel
// ----------------------------------------------------------------

export interface ChannelEntry {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
  community_id: Primitive<CommunityId>;
  channel_type: Primitive<ChannelType>;
}

export interface ChannelBulkCreateRequest {
  channels: ChannelEntry[];
}

export interface ChannelGetIdRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
  community_id: Primitive<CommunityId>;
  channel_type: Primitive<ChannelType>;
}

export interface ChannelGetIdByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: Primitive<CommunityClientId>;
}

export interface ChannelDeleteByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: Primitive<CommunityClientId>;
}

// ----------------------------------------------------------------
// Role
// ----------------------------------------------------------------

export interface RoleEntry {
  client_type: Primitive<RoleClientType>;
  client_id: Primitive<RoleClientId>;
  community_id: Primitive<CommunityId>;
  role_type: number;
}

export interface RoleBulkCreateRequest {
  roles: RoleEntry[];
}

export interface RoleGetIdRequest {
  client_type: Primitive<RoleClientType>;
  client_id: Primitive<RoleClientId>;
  community_id: Primitive<CommunityId>;
  role_type: number;
}

export interface RoleGetIdByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: Primitive<RoleClientId>;
}

export interface RoleDeleteByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: Primitive<RoleClientId>;
}

// ----------------------------------------------------------------
// User
// ----------------------------------------------------------------

export interface UserEntry {
  client_type: number;
  client_id: string;
  user_type: number;
  community_id: Primitive<CommunityId>;
}

export interface UserBulkCreateRequest {
  users: UserEntry[];
}

export interface UserGetIdRequest {
  client_type: number;
  client_id: string;
  user_type?: number;
  community_id: Primitive<CommunityId>;
}

export interface UserGetIdByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: string;
}

export interface UserDeleteByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: string;
}

// ----------------------------------------------------------------
// Message
// ----------------------------------------------------------------

export interface MessageEntry {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
  community_id: Primitive<CommunityId>;
  user_id: Primitive<UserId> | string;
  channel_id: Primitive<ChannelId> | string;
}

export interface MessageBulkCreateRequest {
  messages: MessageEntry[];
}

export interface MessageFindOrCreateRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
  community_id: Primitive<CommunityId>;
  user_id: Primitive<UserId> | string;
  channel_id: Primitive<ChannelId> | string;
}

export interface MessageGetIdRequest {
  client_type: Primitive<CommunityClientType>;
  client_id: Primitive<CommunityClientId>;
  community_id: Primitive<CommunityId>;
  user_id: Primitive<UserId> | string;
  channel_id: Primitive<ChannelId> | string;
}

export interface MessageDeleteByCommunityIdAndClientIdRequest {
  community_id: Primitive<CommunityId>;
  client_id: Primitive<CommunityClientId>;
}
