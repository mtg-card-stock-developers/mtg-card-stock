import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type { CommunityDto } from "@mtg-card-stock/core/entities/dto";
import {
  CommunityClientId,
  CommunityClientType,
} from "@mtg-card-stock/core/entities/vo";
import {
  handleGrpcCall,
  requireNumber,
  requireString,
} from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICommunityLogic } from "../../logic/interfaces/ICommunityLogic.ts";
import type {
  BoolResponse,
  ClientIdsResponse,
  CommunityCreateRequest,
  CommunityDeleteRequest,
  CommunityFindClientIdsNotInRequest,
  CommunityGetIdRequest,
  CommunityIdResponse,
  GrpcRequest,
  GrpcResponse,
  OptionalCommunityIdResponse,
} from "../grpcTypes.ts";
import type { ICommunityHandler } from "../interfaces/ICommunityHandler.ts";

@injectable()
export class CommunityHandler implements ICommunityHandler {
  @inject(LogicTypes.CommunityLogic)
  private readonly communityLogic!: ICommunityLogic;

  async communityCreate(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<CommunityCreateRequest, CommunityIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: CommunityDto = {
          clientType: new CommunityClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new CommunityClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
        };
        const id = await this.communityLogic.create(dto);
        return { id: id.getValue() };
      },
    );
  }

  async communityDelete(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<CommunityDeleteRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const dto: CommunityDto = {
          clientType: new CommunityClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new CommunityClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
        };
        const success = await this.communityLogic.delete(dto);
        return { success };
      },
    );
  }

  async communityGetId(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<CommunityGetIdRequest, OptionalCommunityIdResponse>(
      call,
      callback,
      async (req) => {
        const dto: CommunityDto = {
          clientType: new CommunityClientType(
            requireNumber(req.client_type, "client_type"),
          ),
          clientId: new CommunityClientId(
            BigInt(requireString(req.client_id, "client_id")),
          ),
        };
        const id = await this.communityLogic.getId(dto);
        return { id: id?.getValue() ?? null };
      },
    );
  }

  async communityFindClientIdsNotIn(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      CommunityFindClientIdsNotInRequest,
      ClientIdsResponse
    >(call, callback, async (req) => {
      const clientType = new CommunityClientType(
        requireNumber(req.client_type, "client_type"),
      );
      const clientId = new CommunityClientId(
        BigInt(requireString(req.client_id, "client_id")),
      );
      const clientIds = await this.communityLogic.findClientIdsNotIn(
        clientType,
        [clientId],
      );
      const strIds = clientIds.map((cid) => cid.getValue().toString());
      return { client_ids: strIds };
    });
  }
}
