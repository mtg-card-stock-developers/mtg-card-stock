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
  CustomRole,
  CustomRoleCommand,
  IAuthServiceClient,
  LogicResult,
  PredefinedRole,
  RoleCustomRole,
  RolePredefinedRole,
} from "../interfaces/IAuthServiceClient.ts";

@injectable()
export class AuthServiceClient
  extends BaseGrpcClient
  implements IAuthServiceClient
{
  @inject(CommonTypes.ServerConfig)
  private readonly config!: ServerConfig & GrpcConfig;

  protected getConnectionOptions(): GrpcClientConnectionOptions {
    return {
      protoFile: "auth",
      packageName: "mtg_card_stock.auth",
      serviceName: "AuthService",
      targetUrl: this.config.authServiceUrl,
      useTls: this.config.useTls,
    };
  }

  async checkCustomRolePermission(
    communityId: number,
    userRoleIds: number[],
    commandCategoryType: number,
    commandType: number,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { result: boolean }>(
      "CheckCustomRolePermission",
      {
        community_id: Number(communityId),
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
      "CheckPredefinedRolePermission",
      {
        community_id: Number(communityId),
        user_role_ids: userRoleIds.map(String),
        command_category_type: commandCategoryType,
        command_type: commandType,
      },
    );
    return res.result;
  }

  async getPredefinedRoles(): Promise<PredefinedRole[]> {
    const res = await this.callUnary<object, { roles: PredefinedRole[] }>(
      "GetPredefinedRoles",
      {},
    );
    return res.roles ?? [];
  }

  async getPredefinedRole(id: number): Promise<PredefinedRole | undefined> {
    const res = await this.callUnary<object, { role?: PredefinedRole }>(
      "GetPredefinedRole",
      { id: String(id) },
    );
    return res.role;
  }

  async getCustomRoles(communityId: number): Promise<CustomRole[]> {
    const res = await this.callUnary<object, { roles: CustomRole[] }>(
      "GetCustomRoles",
      { community_id: Number(communityId) },
    );
    return res.roles ?? [];
  }

  async getCustomRole(id: number): Promise<CustomRole | undefined> {
    const res = await this.callUnary<object, { role?: CustomRole }>(
      "GetCustomRole",
      { id: String(id) },
    );
    return res.role;
  }

  async createCustomRole(
    communityId: number,
    name: string,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>("CreateCustomRole", {
      community_id: Number(communityId),
      name,
    });
  }

  async deleteCustomRole(
    communityId: number,
    id: number,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>("DeleteCustomRole", {
      community_id: Number(communityId),
      id: String(id),
    });
  }

  async getCustomRolePermissions(
    communityId: number,
    customRoleId: number,
  ): Promise<CustomRoleCommand[]> {
    const res = await this.callUnary<
      object,
      { permissions: CustomRoleCommand[] }
    >("GetCustomRolePermissions", {
      community_id: Number(communityId),
      custom_role_id: String(customRoleId),
    });
    return res.permissions ?? [];
  }

  async updateCustomRolePermission(
    communityId: number,
    customRoleId: number,
    commandCategoryType: number,
    commandType: number,
    isAllow: boolean,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>(
      "UpdateCustomRolePermission",
      {
        community_id: Number(communityId),
        custom_role_id: String(customRoleId),
        command_category_type: commandCategoryType,
        command_type: commandType,
        is_allow: isAllow,
      },
    );
  }

  async bindCustomRole(
    communityId: number,
    roleId: number,
    customRoleId: number,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>("BindCustomRole", {
      community_id: Number(communityId),
      role_id: String(roleId),
      custom_role_id: String(customRoleId),
    });
  }

  async unbindCustomRole(
    communityId: number,
    roleId: number,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>("UnbindCustomRole", {
      community_id: Number(communityId),
      role_id: String(roleId),
    });
  }

  async bindPredefinedRole(
    roleId: number,
    predefinedRoleId: number,
    communityId: number,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>("BindPredefinedRole", {
      role_id: String(roleId),
      predefined_role_id: String(predefinedRoleId),
      community_id: Number(communityId),
    });
  }

  async unbindPredefinedRole(
    roleId: number,
    communityId: number,
  ): Promise<LogicResult> {
    return await this.callUnary<object, LogicResult>("UnbindPredefinedRole", {
      role_id: String(roleId),
      community_id: Number(communityId),
    });
  }

  async getBoundCustomRole(
    communityId: number,
    roleId: number,
  ): Promise<RoleCustomRole | undefined> {
    const res = await this.callUnary<
      object,
      { role_custom_role?: RoleCustomRole }
    >("GetBoundCustomRole", {
      community_id: Number(communityId),
      role_id: String(roleId),
    });
    return res.role_custom_role;
  }

  async getBoundPredefinedRole(
    communityId: number,
    roleId: number,
  ): Promise<RolePredefinedRole | undefined> {
    const res = await this.callUnary<
      object,
      { role_predefined_role?: RolePredefinedRole }
    >("GetBoundPredefinedRole", {
      community_id: Number(communityId),
      role_id: String(roleId),
    });
    return res.role_predefined_role;
  }
}
