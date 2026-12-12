import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type { UserDto } from "@mtg-card-stock/core/entities/dto";
import {
  UserClientId,
  UserClientType,
  UserCommunityId,
  UserType,
} from "@mtg-card-stock/core/entities/vo";
import {
  handleGrpcCall,
  requireArray,
  requireNumber,
  requireString,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IUserLogic } from "../../logic/interfaces/IUserLogic.ts";
import type {
  BoolResponse,
  DeleteByCommunityIdRequest,
  GrpcRequest,
  GrpcResponse,
  OptionalUserIdResponse,
  UserBulkCreateRequest,
  UserDeleteByCommunityIdAndClientIdRequest,
  UserEntry,
  UserGetIdByCommunityIdAndClientIdRequest,
  UserGetIdRequest,
} from "../grpcTypes.ts";
import type { IUserHandler } from "../interfaces/IUserHandler.ts";

@injectable()
export class UserHandler implements IUserHandler {
  @inject(LogicTypes.UserLogic)
  private readonly userLogic!: IUserLogic;

  async userBulkCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<UserBulkCreateRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const entries = requireArray<UserEntry>(req.users, "users");
        const dtos: UserDto[] = entries.map((e) => ({
          clientType: new UserClientType(
            requireNumber(e.client_type, "users[].client_type"),
          ),
          clientId: new UserClientId(
            BigInt(requireString(e.client_id, "users[].client_id")),
          ),
          userType: new UserType(
            requireNumber(e.user_type, "users[].user_type"),
          ),
          communityId: new UserCommunityId(
            requireNumber(e.community_id, "users[].community_id"),
          ),
        }));
        await this.userLogic.bulkCreate(dtos);
        return { success: true };
      },
    );
  }

  async userGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<UserGetIdRequest, OptionalUserIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: UserDto = {
          clientType: new UserClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new UserClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
          userType: new UserType(
            req.user_type !== undefined
              ? requireNumber(req.user_type, "user_type")
              : UserType.User.getValue(),
          ),
          communityId: new UserCommunityId(
            requireNumber(req.community_id, "community_id"),
          ),
        };
        const id = await this.userLogic.getId(dto);
        return { id: id?.getValue() ?? null };
      },
    );
  }

  async userGetIdByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      UserGetIdByCommunityIdAndClientIdRequest,
      OptionalUserIdResponse
    >(call, callback, async (req) => {
      const id = await this.userLogic.getIdByCommunityIdAndClientId(
        new UserCommunityId(requireNumber(req.community_id, "community_id")),
        new UserClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { id: id?.getValue() ?? null };
    });
  }

  async userDeleteByCommunityIdAndClientId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      UserDeleteByCommunityIdAndClientIdRequest,
      BoolResponse
    >(call, callback, async (req) => {
      const success = await this.userLogic.deleteByCommunityIdAndClientId(
        new UserCommunityId(requireNumber(req.community_id, "community_id")),
        new UserClientId(BigInt(requireString(req.client_id, "client_id"))),
      );
      return { success };
    });
  }

  async userDeleteByCommunityId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<DeleteByCommunityIdRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const success = await this.userLogic.deleteByCommunityId(
          new UserCommunityId(requireNumber(req.community_id, "community_id")),
        );
        return { success };
      },
    );
  }
}
