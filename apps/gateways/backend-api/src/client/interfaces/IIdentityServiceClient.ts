// ----------------------------------------------------------------
// Shared entry types (proto message → TypeScript)
// ----------------------------------------------------------------

export interface ChannelEntry {
  clientType: number;
  clientId: bigint;
  communityId: bigint;
  channelType: number;
}

export interface RoleEntry {
  clientType: number;
  clientId: bigint;
  communityId: bigint;
  roleType: number;
}

export interface UserEntry {
  clientType: number;
  clientId: bigint;
  userType: number;
  communityId: bigint;
}

export interface MessageEntry {
  clientType: number;
  clientId: bigint;
  communityId: bigint;
  userId: bigint;
  channelId: bigint;
}

// ----------------------------------------------------------------
// IIdentityServiceClient
// ----------------------------------------------------------------

export interface IIdentityServiceClient {
  // ---- Community ----
  communityCreate(clientType: number, clientId: bigint): Promise<bigint>;
  communityDelete(clientType: number, clientId: bigint): Promise<boolean>;
  communityGetId(clientType: number, clientId: bigint): Promise<bigint | null>;
  communityFindClientIdsNotIn(
    clientType: number,
    clientId: bigint,
  ): Promise<bigint[]>;

  // ---- Channel ----
  channelBulkCreate(channels: ChannelEntry[]): Promise<boolean>;
  channelGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    channelType: number,
  ): Promise<bigint | null>;
  channelGetIdByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<bigint | null>;
  channelDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean>;
  channelDeleteByCommunityId(communityId: bigint): Promise<boolean>;

  // ---- Role ----
  roleBulkCreate(roles: RoleEntry[]): Promise<boolean>;
  roleGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    roleType: number,
  ): Promise<bigint | null>;
  roleGetIdByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<bigint | null>;
  roleDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean>;
  roleDeleteByCommunityId(communityId: bigint): Promise<boolean>;

  // ---- User ----
  userBulkCreate(users: UserEntry[]): Promise<boolean>;
  userGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
  ): Promise<bigint | null>;
  userGetIdByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<bigint | null>;
  userDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean>;
  userDeleteByCommunityId(communityId: bigint): Promise<boolean>;

  // ---- Message ----
  messageBulkCreate(messages: MessageEntry[]): Promise<boolean>;
  messageFindOrCreate(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    userId: bigint,
    channelId: bigint,
  ): Promise<bigint>;
  messageGetId(
    clientType: number,
    clientId: bigint,
    communityId: bigint,
    userId: bigint,
    channelId: bigint,
  ): Promise<bigint | null>;
  messageDeleteByCommunityIdAndClientId(
    communityId: bigint,
    clientId: bigint,
  ): Promise<boolean>;
  messageDeleteByCommunityId(communityId: bigint): Promise<boolean>;
}
