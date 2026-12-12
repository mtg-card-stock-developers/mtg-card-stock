import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import {
  CommandCategoryType,
  CommandType,
  CommunityId,
  CustomRoleCommandIsAllow,
  CustomRoleId,
  CustomRoleName,
  PredefinedRoleId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import {
  formatLogicResult,
  handleGrpcCall,
  requireField,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICustomRoleLogic } from "../../logic/interfaces/ICustomRoleLogic.ts";
import type { IPredefinedRoleLogic } from "../../logic/interfaces/IPredefinedRoleLogic.ts";
import type {
  BindCustomRoleRequest,
  BindPredefinedRoleRequest,
  BoolResponse,
  CheckPermissionRequest,
  CreateCustomRoleRequest,
  CustomRoleCommandsResponse,
  CustomRoleResponse,
  CustomRolesResponse,
  DeleteCustomRoleRequest,
  GetBoundCustomRoleRequest,
  GetBoundPredefinedRoleRequest,
  GetCustomRolePermissionsRequest,
  GetCustomRoleRequest,
  GetCustomRolesRequest,
  GetPredefinedRoleRequest,
  GrpcRequest,
  GrpcResponse,
  LogicResultResponse,
  PredefinedRoleResponse,
  PredefinedRolesResponse,
  RoleCustomRoleResponse,
  RolePredefinedRoleResponse,
  UnbindCustomRoleRequest,
  UnbindPredefinedRoleRequest,
  UpdateCustomRolePermissionRequest,
} from "../grpcTypes.ts";
import type { IAuthHandler } from "../interfaces/IAuthHandler.ts";

/**
 * AuthService の gRPC ハンドラ実装。
 */
@injectable()
export class AuthHandler implements IAuthHandler {
  @inject(LogicTypes.CustomRoleLogic)
  private readonly customRoleLogic!: ICustomRoleLogic;

  @inject(LogicTypes.PredefinedRoleLogic)
  private readonly predefinedRoleLogic!: IPredefinedRoleLogic;

  // ----------------------------------------------------------------
  // CheckUserCommandPermission
  // ----------------------------------------------------------------

  async checkCustomRolePermission(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<CheckPermissionRequest, BoolResponse>(
      call,
      callback,
      async (req: CheckPermissionRequest) => {
        requireField(req.community_id, "community_id");

        const result = await this.customRoleLogic.checkUserCommandPermission(
          new CommunityId(Number(req.community_id)),
          (req.user_role_ids ?? []).map((id) => new RoleId(Number(id))),
          new CommandCategoryType(req.command_category_type),
          new CommandType(req.command_type),
        );
        return { result };
      },
    );
  }

  async checkPredefinedRolePermission(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<CheckPermissionRequest, BoolResponse>(
      call,
      callback,
      async (req: CheckPermissionRequest) => {
        requireField(req.community_id, "community_id");

        const result =
          await this.predefinedRoleLogic.checkUserCommandPermission(
            new CommunityId(Number(req.community_id)),
            (req.user_role_ids ?? []).map((id) => new RoleId(Number(id))),
            new CommandCategoryType(req.command_category_type),
            new CommandType(req.command_type),
          );
        return { result };
      },
    );
  }

  // ----------------------------------------------------------------
  // PredefinedRole
  // ----------------------------------------------------------------

  async getPredefinedRoles(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<Record<string, never>, PredefinedRolesResponse>(
      call,
      callback,
      async () => {
        const roles = await this.predefinedRoleLogic.getAllPredefinedRoles();
        return {
          roles: roles.map((r) => ({
            id: r.id.getValue(),
            name: r.name.getValue(),
          })),
        };
      },
    );
  }

  async getPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<GetPredefinedRoleRequest, PredefinedRoleResponse>(
      call,
      callback,
      async (req: GetPredefinedRoleRequest) => {
        requireField(req.id, "id");

        const role = await this.predefinedRoleLogic.getPredefinedRoleById(
          new PredefinedRoleId(Number(req.id)),
        );

        if (!role) {
          return { role: undefined };
        }

        return {
          role: {
            id: role.id.getValue(),
            name: role.name.getValue(),
          },
        };
      },
    );
  }

  async bindPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<BindPredefinedRoleRequest, LogicResultResponse>(
      call,
      callback,
      async (req: BindPredefinedRoleRequest) => {
        requireField(req.role_id, "role_id");
        requireField(req.predefined_role_id, "predefined_role_id");
        requireField(req.community_id, "community_id");

        const result = await this.predefinedRoleLogic.bindRoleToPredefinedRole(
          new RoleId(Number(req.role_id)),
          new PredefinedRoleId(Number(req.predefined_role_id)),
          new CommunityId(Number(req.community_id)),
        );
        return formatLogicResult(result);
      },
    );
  }

  async unbindPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<UnbindPredefinedRoleRequest, LogicResultResponse>(
      call,
      callback,
      async (req: UnbindPredefinedRoleRequest) => {
        requireField(req.role_id, "role_id");
        requireField(req.community_id, "community_id");

        const result =
          await this.predefinedRoleLogic.releaseRoleFromPredefinedRole(
            new RoleId(Number(req.role_id)),
            new CommunityId(Number(req.community_id)),
          );
        return formatLogicResult(result);
      },
    );
  }

  // ----------------------------------------------------------------
  // CustomRole
  // ----------------------------------------------------------------

  async getCustomRoles(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<GetCustomRolesRequest, CustomRolesResponse>(
      call,
      callback,
      async (req: GetCustomRolesRequest) => {
        requireField(req.community_id, "community_id");

        const roles = await this.customRoleLogic.getAllCustomRoles(
          new CommunityId(Number(req.community_id)),
        );
        return {
          roles: roles.map((r) => ({
            id: r.id.getValue(),
            community_id: r.communityId.getValue(),
            name: r.name.getValue(),
          })),
        };
      },
    );
  }

  async getCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<GetCustomRoleRequest, CustomRoleResponse>(
      call,
      callback,
      async (req: GetCustomRoleRequest) => {
        requireField(req.id, "id");

        const role = await this.customRoleLogic.getCustomRoleById(
          new CustomRoleId(Number(req.id)),
        );
        if (!role) {
          return { role: undefined };
        }
        return {
          role: {
            id: role.id.getValue(),
            community_id: role.communityId.getValue(),
            name: role.name.getValue(),
          },
        };
      },
    );
  }

  async createCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<CreateCustomRoleRequest, LogicResultResponse>(
      call,
      callback,
      async (req: CreateCustomRoleRequest) => {
        requireField(req.community_id, "community_id");
        requireField(req.name, "name");

        const result = await this.customRoleLogic.createCustomRole(
          new CommunityId(Number(req.community_id)),
          new CustomRoleName(req.name),
        );
        return formatLogicResult(result);
      },
    );
  }

  async deleteCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<DeleteCustomRoleRequest, LogicResultResponse>(
      call,
      callback,
      async (req: DeleteCustomRoleRequest) => {
        requireField(req.community_id, "community_id");
        requireField(req.id, "id");

        const result = await this.customRoleLogic.deleteCustomRole(
          new CommunityId(Number(req.community_id)),
          new CustomRoleId(Number(req.id)),
        );
        return formatLogicResult(result);
      },
    );
  }

  async getCustomRolePermissions(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      GetCustomRolePermissionsRequest,
      CustomRoleCommandsResponse
    >(call, callback, async (req: GetCustomRolePermissionsRequest) => {
      requireField(req.community_id, "community_id");
      requireField(req.custom_role_id, "custom_role_id");

      const permissions =
        await this.customRoleLogic.getCommandPermissionsByCustomRoleId(
          new CommunityId(Number(req.community_id)),
          new CustomRoleId(Number(req.custom_role_id)),
        );
      return {
        permissions: permissions.map((p) => ({
          custom_role_id: p.customRoleId.getValue(),
          command_category_type: p.commandCategoryType.getValue(),
          command_type: p.commandType.getValue(),
          is_allow: p.isAllow.getValue(),
        })),
      };
    });
  }

  async updateCustomRolePermission(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      UpdateCustomRolePermissionRequest,
      LogicResultResponse
    >(call, callback, async (req: UpdateCustomRolePermissionRequest) => {
      requireField(req.community_id, "community_id");
      requireField(req.custom_role_id, "custom_role_id");
      requireField(req.command_category_type, "command_category_type");
      requireField(req.command_type, "command_type");
      requireField(req.is_allow, "is_allow");

      const result = await this.customRoleLogic.updateCommandPermission(
        new CommunityId(Number(req.community_id)),
        new CustomRoleId(Number(req.custom_role_id)),
        new CommandCategoryType(req.command_category_type),
        new CommandType(req.command_type),
        new CustomRoleCommandIsAllow(req.is_allow),
      );
      return formatLogicResult(result);
    });
  }

  async bindCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<BindCustomRoleRequest, LogicResultResponse>(
      call,
      callback,
      async (req: BindCustomRoleRequest) => {
        requireField(req.community_id, "community_id");
        requireField(req.role_id, "role_id");
        requireField(req.custom_role_id, "custom_role_id");

        const result = await this.customRoleLogic.bindRoleToCustomRole(
          new CommunityId(Number(req.community_id)),
          new RoleId(Number(req.role_id)),
          new CustomRoleId(Number(req.custom_role_id)),
        );
        return formatLogicResult(result);
      },
    );
  }

  async unbindCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<UnbindCustomRoleRequest, LogicResultResponse>(
      call,
      callback,
      async (req: UnbindCustomRoleRequest) => {
        requireField(req.community_id, "community_id");
        requireField(req.role_id, "role_id");

        const result = await this.customRoleLogic.releaseRoleFromCustomRole(
          new CommunityId(Number(req.community_id)),
          new RoleId(Number(req.role_id)),
        );
        return formatLogicResult(result);
      },
    );
  }

  // ----------------------------------------------------------------
  // Role
  // ----------------------------------------------------------------

  async getBoundCustomRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<GetBoundCustomRoleRequest, RoleCustomRoleResponse>(
      call,
      callback,
      async (req: GetBoundCustomRoleRequest) => {
        requireField(req.community_id, "community_id");
        requireField(req.role_id, "role_id");

        const roleCustomRole =
          await this.customRoleLogic.getRoleCustomRoleByRoleId(
            new RoleId(Number(req.role_id)),
            new CommunityId(Number(req.community_id)),
          );
        if (!roleCustomRole) {
          return { role_custom_role: undefined };
        }
        return {
          role_custom_role: {
            role_id: roleCustomRole.roleId.getValue(),
            custom_role_id: roleCustomRole.customRoleId.getValue(),
            community_id: roleCustomRole.communityId.getValue(),
          },
        };
      },
    );
  }

  async getBoundPredefinedRole(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      GetBoundPredefinedRoleRequest,
      RolePredefinedRoleResponse
    >(call, callback, async (req: GetBoundPredefinedRoleRequest) => {
      requireField(req.community_id, "community_id");
      requireField(req.role_id, "role_id");

      const rolePredefinedRole =
        await this.predefinedRoleLogic.getRolePredefinedRoleByRoleId(
          new RoleId(Number(req.role_id)),
          new CommunityId(Number(req.community_id)),
        );
      if (!rolePredefinedRole) {
        return { role_predefined_role: undefined };
      }
      return {
        role_predefined_role: {
          role_id: rolePredefinedRole.roleId.getValue(),
          predefined_role_id: rolePredefinedRole.predefinedRoleId.getValue(),
          community_id: rolePredefinedRole.communityId.getValue(),
        },
      };
    });
  }
}
