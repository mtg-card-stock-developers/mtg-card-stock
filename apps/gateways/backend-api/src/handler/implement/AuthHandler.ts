import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
import { handleGrpcCall } from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type {
  IAuthServiceClient,
  LogicResult,
} from "../../client/interfaces/IAuthServiceClient.ts";
import { ClientTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IAuthHandler } from "../interfaces/IAuthHandler.ts";

const GATEWAY_OPTS = { isGateway: true } as const;

@injectable()
export class AuthHandler implements IAuthHandler {
  @inject(ClientTypes.AuthServiceClient)
  private readonly authServiceClient!: IAuthServiceClient;

  async checkCustomRolePermission(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        community_id: string;
        user_role_ids?: string[];
        command_category_type: number;
        command_type: number;
      },
      { result: boolean }
    >(
      call,
      callback,
      async (req) => {
        const result = await this.authServiceClient.checkCustomRolePermission(
          Number(req.community_id),
          (req.user_role_ids ?? []).map(Number),
          req.command_category_type,
          req.command_type,
        );
        return { result };
      },
      GATEWAY_OPTS,
    );
  }

  async checkPredefinedRolePermission(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        community_id: string;
        user_role_ids?: string[];
        command_category_type: number;
        command_type: number;
      },
      { result: boolean }
    >(
      call,
      callback,
      async (req) => {
        const result =
          await this.authServiceClient.checkPredefinedRolePermission(
            Number(req.community_id),
            (req.user_role_ids ?? []).map(Number),
            req.command_category_type,
            req.command_type,
          );
        return { result };
      },
      GATEWAY_OPTS,
    );
  }

  async getPredefinedRoles(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      Record<string, never>,
      { roles: { id: string; name: string }[] }
    >(
      call,
      callback,
      async () => {
        const roles = await this.authServiceClient.getPredefinedRoles();
        return { roles };
      },
      GATEWAY_OPTS,
    );
  }

  async getPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { id: string },
      { role?: { id: string; name: string } }
    >(
      call,
      callback,
      async (req) => {
        const role = await this.authServiceClient.getPredefinedRole(
          Number(req.id),
        );
        return role ? { role } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async getCustomRoles(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string },
      { roles: { id: string; community_id: string; name: string }[] }
    >(
      call,
      callback,
      async (req) => {
        const roles = await this.authServiceClient.getCustomRoles(
          Number(req.community_id),
        );
        return { roles };
      },
      GATEWAY_OPTS,
    );
  }

  async getCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { id: string },
      { role?: { id: string; community_id: string; name: string } }
    >(
      call,
      callback,
      async (req) => {
        const role = await this.authServiceClient.getCustomRole(Number(req.id));
        return role ? { role } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async createCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<{ community_id: string; name: string }, LogicResult>(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.createCustomRole(
          Number(req.community_id),
          req.name,
        );
      },
      GATEWAY_OPTS,
    );
  }

  async deleteCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<{ community_id: string; id: string }, LogicResult>(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.deleteCustomRole(
          Number(req.community_id),
          Number(req.id),
        );
      },
      GATEWAY_OPTS,
    );
  }

  async getCustomRolePermissions(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; custom_role_id: string },
      {
        permissions: {
          custom_role_id: string;
          command_category_type: number;
          command_type: number;
          is_allow: boolean;
        }[];
      }
    >(
      call,
      callback,
      async (req) => {
        const permissions =
          await this.authServiceClient.getCustomRolePermissions(
            Number(req.community_id),
            Number(req.custom_role_id),
          );
        return { permissions };
      },
      GATEWAY_OPTS,
    );
  }

  async updateCustomRolePermission(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        community_id: string;
        custom_role_id: string;
        command_category_type: number;
        command_type: number;
        is_allow: boolean;
      },
      LogicResult
    >(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.updateCustomRolePermission(
          Number(req.community_id),
          Number(req.custom_role_id),
          req.command_category_type,
          req.command_type,
          req.is_allow,
        );
      },
      GATEWAY_OPTS,
    );
  }

  async bindCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; role_id: string; custom_role_id: string },
      LogicResult
    >(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.bindCustomRole(
          Number(req.community_id),
          Number(req.role_id),
          Number(req.custom_role_id),
        );
      },
      GATEWAY_OPTS,
    );
  }

  async unbindCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; role_id: string },
      LogicResult
    >(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.unbindCustomRole(
          Number(req.community_id),
          Number(req.role_id),
        );
      },
      GATEWAY_OPTS,
    );
  }

  async bindPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { role_id: string; predefined_role_id: string; community_id: string },
      LogicResult
    >(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.bindPredefinedRole(
          Number(req.role_id),
          Number(req.predefined_role_id),
          Number(req.community_id),
        );
      },
      GATEWAY_OPTS,
    );
  }

  async unbindPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { role_id: string; community_id: string },
      LogicResult
    >(
      call,
      callback,
      async (req) => {
        return await this.authServiceClient.unbindPredefinedRole(
          Number(req.role_id),
          Number(req.community_id),
        );
      },
      GATEWAY_OPTS,
    );
  }

  async getBoundCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; role_id: string },
      {
        role_custom_role?: {
          role_id: string;
          custom_role_id: string;
          community_id: string;
        };
      }
    >(
      call,
      callback,
      async (req) => {
        const role_custom_role =
          await this.authServiceClient.getBoundCustomRole(
            Number(req.community_id),
            Number(req.role_id),
          );
        return role_custom_role ? { role_custom_role } : {};
      },
      GATEWAY_OPTS,
    );
  }

  async getBoundPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: string; role_id: string },
      {
        role_predefined_role?: {
          role_id: string;
          predefined_role_id: string;
          community_id: string;
        };
      }
    >(
      call,
      callback,
      async (req) => {
        const role_predefined_role =
          await this.authServiceClient.getBoundPredefinedRole(
            Number(req.community_id),
            Number(req.role_id),
          );
        return role_predefined_role ? { role_predefined_role } : {};
      },
      GATEWAY_OPTS,
    );
  }

  getRpcMap(): Record<string, keyof IAuthHandler> {
    return {
      CheckCustomRolePermission: "checkCustomRolePermission",
      CheckPredefinedRolePermission: "checkPredefinedRolePermission",
      GetPredefinedRoles: "getPredefinedRoles",
      GetPredefinedRole: "getPredefinedRole",
      GetCustomRoles: "getCustomRoles",
      GetCustomRole: "getCustomRole",
      CreateCustomRole: "createCustomRole",
      DeleteCustomRole: "deleteCustomRole",
      GetCustomRolePermissions: "getCustomRolePermissions",
      UpdateCustomRolePermission: "updateCustomRolePermission",
      BindCustomRole: "bindCustomRole",
      UnbindCustomRole: "unbindCustomRole",
      BindPredefinedRole: "bindPredefinedRole",
      UnbindPredefinedRole: "unbindPredefinedRole",
      GetBoundCustomRole: "getBoundCustomRole",
      GetBoundPredefinedRole: "getBoundPredefinedRole",
    };
  }
}
