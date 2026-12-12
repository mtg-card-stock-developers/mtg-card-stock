import * as grpc from "@grpc/grpc-js";
import { loadGrpcServiceConstructor } from "@mtg-card-stock/contracts/loader-options";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
import type { WaiwaiResultDto } from "@mtg-card-stock/core/entities/dto";
import { ServiceType } from "@mtg-card-stock/core/entities/vo";
import {
  AlreadyExistsError,
  AppError,
  type ErrorCode,
  ExternalServiceError,
  NotFoundError,
  PermissionDeniedError,
  RepositoryError,
  ValidationError,
} from "@mtg-card-stock/core/errors";
import { inject, injectable } from "inversify";
import type { GrpcConfig } from "../../config/index.js";
import { SHARED_DI_TYPES } from "../../DITypes.js";
import type {
  ChannelEntry,
  CustomRoleBackend,
  CustomRoleCommandBackend,
  IBackendApiClient,
  LogicResultBackend,
  PredefinedRoleBackend,
  RoleCustomRoleBackend,
  RoleEntry,
  RolePredefinedRoleBackend,
  UserEntry,
} from "../interfaces/IBackendApiClient.js";

function tryRestoreAppError(response: GrpcResponse): AppError | null {
  if (!response.data || response.data === "null") {
    return null;
  }
  try {
    const errorData = JSON.parse(response.data) as {
      name?: string;
      message?: string;
      details?: unknown;
    };
    const { name, details } = errorData;
    const message = errorData.message ?? `[${response.code}] Backend error.`;

    switch (name) {
      case "ValidationError":
        return new ValidationError(message, details);
      case "NotFoundError":
        return new NotFoundError(message, details);
      case "AlreadyExistsError":
        return new AlreadyExistsError(message, details);
      case "PermissionDeniedError":
        return new PermissionDeniedError(message, details);
      case "ExternalServiceError":
        return new ExternalServiceError(message, details);
      case "RepositoryError":
        return new RepositoryError(message, details);
      default:
        if (name?.endsWith("Error")) {
          return new AppError(response.code as ErrorCode, message, details);
        }
    }
  } catch {
    // Non-JSON or non-AppError payload
  }
  return null;
}

function restoreAppErrorFromResult(response: GrpcResponse): Error {
  return (
    tryRestoreAppError(response) ??
    new Error(`[${response.code}] Backend error.`)
  );
}

interface UnaryCallOptions {
  readonly metadata?: grpc.Metadata;
  readonly timeoutMs?: number;
  readonly rawEnvelope?: boolean;
}

@injectable()
export class BackendApiClient implements IBackendApiClient {
  private readonly clientPromises = new Map<
    string,
    Promise<InstanceType<grpc.ServiceClientConstructor>>
  >();

  constructor(
    @inject(SHARED_DI_TYPES.GrpcConfig)
    private readonly config: GrpcConfig,
  ) {}

  protected getServiceClient(
    protoFileName: string,
    packagePath: string,
    serviceName: string,
  ): Promise<InstanceType<grpc.ServiceClientConstructor>> {
    const cacheKey = `${packagePath}.${serviceName}`;
    let promise = this.clientPromises.get(cacheKey);
    if (!promise) {
      promise = loadGrpcServiceConstructor(
        protoFileName,
        packagePath,
        serviceName,
        this.config.protoBasePath || undefined,
      )
        .then((ServiceCtor) => {
          const credentials = this.config.useTls
            ? grpc.credentials.createSsl()
            : grpc.credentials.createInsecure();
          return new ServiceCtor(this.config.backendApiUrl, credentials);
        })
        .catch((err) => {
          this.clientPromises.delete(cacheKey);
          throw err;
        });
      this.clientPromises.set(cacheKey, promise);
    }
    return promise;
  }

  private getUtilityClient(): Promise<
    InstanceType<grpc.ServiceClientConstructor>
  > {
    return this.getServiceClient(
      this.config.protoFileName || "utility",
      "mtg_card_stock.utility",
      "UtilityService",
    );
  }

  private getFeatureClient(): Promise<
    InstanceType<grpc.ServiceClientConstructor>
  > {
    return this.getServiceClient(
      "feature",
      "mtg_card_stock.feature",
      "FeatureService",
    );
  }

  private getIdentityClient(): Promise<
    InstanceType<grpc.ServiceClientConstructor>
  > {
    return this.getServiceClient(
      "identity",
      "mtg_card_stock.identity",
      "IdentityService",
    );
  }

  private getAuthClient(): Promise<
    InstanceType<grpc.ServiceClientConstructor>
  > {
    return this.getServiceClient("auth", "mtg_card_stock.auth", "AuthService");
  }

  private async callUnary<TReq extends object, TRes>(
    clientPromise: Promise<InstanceType<grpc.ServiceClientConstructor>>,
    methodName: string,
    request: TReq,
    options?: UnaryCallOptions,
  ): Promise<TRes> {
    const client = await clientPromise;
    const timeoutMs = options?.timeoutMs ?? this.config.timeoutMs;
    const deadline = new Date(Date.now() + timeoutMs);
    const grpcReq: GrpcRequest = { data: JSON.stringify(request) };

    return new Promise<TRes>((resolve, reject) => {
      const rpcFn = (
        client as unknown as Record<string, (...args: unknown[]) => void>
      )[methodName];
      if (typeof rpcFn !== "function") {
        reject(new Error(`gRPC client method "${methodName}" does not exist`));
        return;
      }

      const callback = (
        error: grpc.ServiceError | null,
        response: GrpcResponse,
      ): void => {
        if (error) {
          reject(error);
          return;
        }

        if (options?.rawEnvelope) {
          if (response && !response.ok) {
            const restored = tryRestoreAppError(response);
            if (restored) {
              reject(restored);
              return;
            }
          }
          resolve({
            ok: Boolean(response?.ok),
            code: response?.code ?? "",
            data:
              response?.data && response.data !== "null" ? response.data : "",
          } as unknown as TRes);
          return;
        }

        if (response && !response.ok) {
          reject(restoreAppErrorFromResult(response));
          return;
        }

        if (response?.data && response.data !== "null") {
          resolve(JSON.parse(response.data) as TRes);
          return;
        }

        resolve(undefined as unknown as TRes);
      };

      if (options?.metadata) {
        rpcFn.call(client, grpcReq, options.metadata, { deadline }, callback);
      } else {
        rpcFn.call(client, grpcReq, { deadline }, callback);
      }
    });
  }

  async waiwai(): Promise<WaiwaiResultDto> {
    const res = await this.callUnary<object, { message?: string } | undefined>(
      this.getUtilityClient(),
      "Waiwai",
      {},
    );
    return { message: res?.message ?? "" };
  }

  async getEnabledFeatures(guildId: string): Promise<string[]> {
    const communityId = await this.communityGetId(guildId);
    if (!communityId) return [];

    const res = await this.callUnary<
      object,
      { feature_names?: string[] } | undefined
    >(this.getFeatureClient(), "GetEnabledFeatures", {
      community_id: communityId,
    });
    return res?.feature_names ?? [];
  }

  async getAllBotFeatures(): Promise<
    { id: number; name: string; description: string }[]
  > {
    const res = await this.callUnary<
      object,
      | { features?: { id: number; name: string; description: string }[] }
      | undefined
    >(this.getFeatureClient(), "GetAllBotFeatures", {});
    return res?.features ?? [];
  }

  async setFeatureToggle(
    communityId: number,
    featureName: string,
    isEnabled: boolean,
  ): Promise<boolean> {
    const apiKey = this.config.adminApiKey?.trim();
    if (!apiKey) {
      throw new ValidationError(
        "ADMIN_API_KEY is required for setFeatureToggle",
      );
    }

    const metadata = new grpc.Metadata();
    metadata.add("x-api-key", apiKey);

    const res = await this.callUnary<object, { success?: boolean } | undefined>(
      this.getFeatureClient(),
      "SetFeatureToggle",
      {
        community_id: communityId,
        feature_name: featureName,
        is_enabled: isEnabled,
      },
      { metadata },
    );
    return res?.success ?? false;
  }

  async communityCreate(guildId: string): Promise<number> {
    const res = await this.callUnary<object, { id: string }>(
      this.getIdentityClient(),
      "CommunityCreate",
      {
        client_type: ServiceType.Discord.getValue(),
        client_id: guildId,
      },
    );
    return Number(res.id);
  }

  async communityGetId(guildId: string): Promise<number | undefined> {
    try {
      const res = await this.callUnary<object, { id?: string } | undefined>(
        this.getIdentityClient(),
        "CommunityGetId",
        {
          client_type: ServiceType.Discord.getValue(),
          client_id: guildId,
        },
      );
      if (res && res.id !== undefined && res.id !== "0") {
        return Number(res.id);
      }
      return undefined;
    } catch (error) {
      if (
        (error as grpc.ServiceError).code === grpc.status.NOT_FOUND ||
        error instanceof NotFoundError
      ) {
        return undefined;
      }
      throw error;
    }
  }

  async communityDelete(guildId: string): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "CommunityDelete",
      {
        client_type: ServiceType.Discord.getValue(),
        client_id: guildId,
      },
    );
    return res.success;
  }

  async channelBulkCreate(channels: ChannelEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "ChannelBulkCreate",
      {
        channels: channels.map((c) => ({
          client_type: c.clientType,
          client_id: String(c.clientId),
          community_id: String(c.communityId),
          channel_type: c.channelType,
        })),
      },
    );
    return res.success;
  }

  async channelDeleteByCommunityId(communityId: number): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "ChannelDeleteByCommunityId",
      { community_id: String(communityId) },
    );
    return res.success;
  }

  async channelDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "ChannelDeleteByCommunityIdAndClientId",
      { community_id: String(communityId), client_id: clientId },
    );
    return res.success;
  }

  async roleBulkCreate(roles: RoleEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "RoleBulkCreate",
      {
        roles: roles.map((r) => ({
          client_type: r.clientType,
          client_id: String(r.clientId),
          community_id: String(r.communityId),
          role_type: r.roleType,
        })),
      },
    );
    return res.success;
  }

  async roleDeleteByCommunityId(communityId: number): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "RoleDeleteByCommunityId",
      { community_id: String(communityId) },
    );
    return res.success;
  }

  async roleDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "RoleDeleteByCommunityIdAndClientId",
      { community_id: String(communityId), client_id: clientId },
    );
    return res.success;
  }

  async userBulkCreate(users: UserEntry[]): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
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

  async userDeleteByCommunityId(communityId: number): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "UserDeleteByCommunityId",
      { community_id: String(communityId) },
    );
    return res.success;
  }

  async userDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "UserDeleteByCommunityIdAndClientId",
      { community_id: String(communityId), client_id: clientId },
    );
    return res.success;
  }

  async messageDeleteByCommunityId(communityId: number): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "MessageDeleteByCommunityId",
      { community_id: String(communityId) },
    );
    return res.success;
  }

  async messageDeleteByCommunityIdAndClientId(
    communityId: number,
    clientId: string,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { success: boolean }>(
      this.getIdentityClient(),
      "MessageDeleteByCommunityIdAndClientId",
      { community_id: String(communityId), client_id: clientId },
    );
    return res.success;
  }

  async messageGetId(
    clientType: number,
    clientId: string,
    communityId: number,
    userId: string,
    channelId: string,
  ): Promise<string | null> {
    const res = await this.callUnary<object, { id?: string } | undefined>(
      this.getIdentityClient(),
      "MessageGetId",
      {
        client_type: clientType,
        client_id: clientId,
        community_id: String(communityId),
        user_id: userId,
        channel_id: channelId,
      },
    );
    return res?.id ?? null;
  }

  async checkCustomRolePermission(
    communityId: number,
    userRoleIds: number[],
    commandCategoryType: number,
    commandType: number,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { result: boolean }>(
      this.getAuthClient(),
      "CheckCustomRolePermission",
      {
        community_id: String(communityId),
        user_role_ids: userRoleIds.map(String),
        command_category_type: commandCategoryType,
        command_type: commandType,
      },
    );
    return res.result;
  }

  async checkPredefinedRolePermission(
    communityId: number,
    userRoleIds: number[],
    commandCategoryType: number,
    commandType: number,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { result: boolean }>(
      this.getAuthClient(),
      "CheckPredefinedRolePermission",
      {
        community_id: String(communityId),
        user_role_ids: userRoleIds.map(String),
        command_category_type: commandCategoryType,
        command_type: commandType,
      },
    );
    return res.result;
  }

  async getAllPredefinedRoles(): Promise<PredefinedRoleBackend[]> {
    const res = await this.callUnary<
      object,
      { roles?: PredefinedRoleBackend[] } | undefined
    >(this.getAuthClient(), "GetPredefinedRoles", {});
    return res?.roles ?? [];
  }

  async getPredefinedRoleById(
    id: number,
  ): Promise<PredefinedRoleBackend | undefined> {
    const res = await this.callUnary<
      object,
      { role?: PredefinedRoleBackend } | undefined
    >(this.getAuthClient(), "GetPredefinedRole", { id: String(id) });
    return res?.role;
  }

  async bindRoleToPredefinedRole(
    roleId: number,
    predefinedRoleId: number,
    communityId: number,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "BindPredefinedRole",
      {
        role_id: String(roleId),
        predefined_role_id: String(predefinedRoleId),
        community_id: String(communityId),
      },
      { rawEnvelope: true },
    );
  }

  async releaseRoleFromPredefinedRole(
    roleId: number,
    communityId: number,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "UnbindPredefinedRole",
      {
        role_id: String(roleId),
        community_id: String(communityId),
      },
      { rawEnvelope: true },
    );
  }

  async getAllCustomRoles(communityId: number): Promise<CustomRoleBackend[]> {
    const res = await this.callUnary<
      object,
      { roles?: CustomRoleBackend[] } | undefined
    >(this.getAuthClient(), "GetCustomRoles", {
      community_id: String(communityId),
    });
    return res?.roles ?? [];
  }

  async getCustomRoleById(id: number): Promise<CustomRoleBackend | undefined> {
    const res = await this.callUnary<
      object,
      { role?: CustomRoleBackend } | undefined
    >(this.getAuthClient(), "GetCustomRole", { id: String(id) });
    return res?.role;
  }

  async createCustomRole(
    communityId: number,
    name: string,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "CreateCustomRole",
      {
        community_id: String(communityId),
        name,
      },
      { rawEnvelope: true },
    );
  }

  async deleteCustomRole(
    communityId: number,
    id: number,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "DeleteCustomRole",
      {
        community_id: String(communityId),
        id: String(id),
      },
      { rawEnvelope: true },
    );
  }

  async getCommandPermissionsByCustomRoleId(
    communityId: number,
    customRoleId: number,
  ): Promise<CustomRoleCommandBackend[]> {
    const res = await this.callUnary<
      object,
      { permissions?: CustomRoleCommandBackend[] } | undefined
    >(this.getAuthClient(), "GetCustomRolePermissions", {
      community_id: String(communityId),
      custom_role_id: String(customRoleId),
    });
    return res?.permissions ?? [];
  }

  async updateCommandPermission(
    communityId: number,
    customRoleId: number,
    commandCategoryType: number,
    commandType: number,
    isAllow: boolean,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "UpdateCustomRolePermission",
      {
        community_id: String(communityId),
        custom_role_id: String(customRoleId),
        command_category_type: commandCategoryType,
        command_type: commandType,
        is_allow: isAllow,
      },
      { rawEnvelope: true },
    );
  }

  async bindRoleToCustomRole(
    communityId: number,
    roleId: number,
    customRoleId: number,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "BindCustomRole",
      {
        community_id: String(communityId),
        role_id: String(roleId),
        custom_role_id: String(customRoleId),
      },
      { rawEnvelope: true },
    );
  }

  async releaseRoleFromCustomRole(
    communityId: number,
    roleId: number,
  ): Promise<LogicResultBackend> {
    return this.callUnary<object, LogicResultBackend>(
      this.getAuthClient(),
      "UnbindCustomRole",
      {
        community_id: String(communityId),
        role_id: String(roleId),
      },
      { rawEnvelope: true },
    );
  }

  async getRoleIdByCommunityIdAndClientId(
    communityId: number,
    clientId: bigint,
  ): Promise<number | undefined> {
    const res = await this.callUnary<object, { id?: string } | undefined>(
      this.getIdentityClient(),
      "RoleGetIdByCommunityIdAndClientId",
      {
        community_id: String(communityId),
        client_id: String(clientId),
      },
    );
    return res?.id ? Number(res.id) : undefined;
  }

  async getRoleCustomRoleByRoleId(
    communityId: number,
    roleId: number,
  ): Promise<RoleCustomRoleBackend | undefined> {
    const res = await this.callUnary<
      object,
      { role_custom_role?: RoleCustomRoleBackend } | undefined
    >(this.getAuthClient(), "GetBoundCustomRole", {
      community_id: String(communityId),
      role_id: String(roleId),
    });
    return res?.role_custom_role;
  }

  async getRolePredefinedRoleByRoleId(
    communityId: number,
    roleId: number,
  ): Promise<RolePredefinedRoleBackend | undefined> {
    const res = await this.callUnary<
      object,
      { role_predefined_role?: RolePredefinedRoleBackend } | undefined
    >(this.getAuthClient(), "GetBoundPredefinedRole", {
      community_id: String(communityId),
      role_id: String(roleId),
    });
    return res?.role_predefined_role;
  }
}
