import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type { RoleDto } from "@mtg-card-stock/core/entities/dto";
import {
  RoleClientId,
  RoleClientType,
  RoleCommunityId,
} from "@mtg-card-stock/core/entities/vo";
import {
  handleGrpcCall,
  requireArray,
  requireNumber,
  requireString,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IRoleLogic } from "../../logic/interfaces/IRoleLogic.ts";
import type {
  BoolResponse,
  DeleteByCommunityIdRequest,
  GrpcRequest,
  GrpcResponse,
  OptionalRoleIdResponse,
  RoleBulkCreateRequest,
  RoleDeleteByCommunityIdAndClientIdRequest,
  RoleEntry,
  RoleGetIdByCommunityIdAndClientIdRequest,
  RoleGetIdRequest,
} from "../grpcTypes.ts";
import type { IRoleHandler } from "../interfaces/IRoleHandler.ts";

@injectable()
export class RoleHandler implements IRoleHandler {
  @inject(LogicTypes.RoleLogic)
  private readonly roleLogic!: IRoleLogic;

  async roleBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<RoleBulkCreateRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const entries = requireArray<RoleEntry>(req.roles, "roles");
        const dtos: RoleDto[] = entries.map((e) => ({
          clientType: new RoleClientType(
            requireNumber(e.client_type, "roles[].client_type"),
          ),
          clientId: new RoleClientId(
            BigInt(requireString(e.client_id, "roles[].client_id")),
          ),
          communityId: new RoleCommunityId(
            requireNumber(e.community_id, "roles[].community_id"),
          ),
        }));
        await this.roleLogic.bulkCreate(dtos);
        return { success: true };
      },
    );
  }

  async roleGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<RoleGetIdRequest, OptionalRoleIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: RoleDto = {
          clientType: new RoleClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new RoleClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
          communityId: new RoleCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
        };
        const id = await this.roleLogic.getId(dto);
        return { id: id?.getValue() ?? null };
      },
    );
  }

  async roleGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      RoleGetIdByCommunityIdAndClientIdRequest,
      OptionalRoleIdResponse
    >(call, callback, async (req) => {
      const id = await this.roleLogic.getIdByCommunityIdAndClientId(
        new RoleCommunityId(requireNumber(req.community_id, "community_id")),
        new RoleClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { id: id?.getValue() ?? null };
    });
  }

  async roleDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      RoleDeleteByCommunityIdAndClientIdRequest,
      BoolResponse
    >(call, callback, async (req) => {
      const success = await this.roleLogic.deleteByCommunityIdAndClientId(
        new RoleCommunityId(requireNumber(req.community_id, "community_id")),
        new RoleClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { success };
    });
  }

  async roleDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<DeleteByCommunityIdRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const success = await this.roleLogic.deleteByCommunityId(
          new RoleCommunityId(requireNumber(req.community_id, "community_id")),
        );
        return { success };
      },
    );
  }
}
