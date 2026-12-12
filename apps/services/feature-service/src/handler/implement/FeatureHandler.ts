import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import type { FeatureToggleDto } from "@mtg-card-stock/core/entities/dto";
import { BotFeatureName, CommunityId } from "@mtg-card-stock/core/entities/vo";
import { handleGrpcCall } from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import { LogicTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IBotFeatureLogic } from "../../logic/interfaces/IBotFeatureLogic.ts";
import type { IFeatureToggleLogic } from "../../logic/interfaces/IFeatureToggleLogic.ts";
import type {
  BoolResponse,
  Empty,
  GetAllBotFeaturesResponse,
  GetEnabledFeaturesRequest,
  GetEnabledFeaturesResponse,
  GrpcRequest,
  GrpcResponse,
  SetFeatureToggleRequest,
} from "../grpcTypes.ts";
import type { IFeatureHandler } from "../interfaces/IFeatureHandler.ts";

@injectable()
export class FeatureHandler implements IFeatureHandler {
  @inject(LogicTypes.BotFeatureLogic)
  private readonly botFeatureLogic!: IBotFeatureLogic;

  @inject(LogicTypes.FeatureToggleLogic)
  private readonly featureToggleLogic!: IFeatureToggleLogic;

  async getEnabledFeatures(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      GetEnabledFeaturesRequest,
      GetEnabledFeaturesResponse
    >(call, callback, async (req) => {
      const communityId = new CommunityId(req.community_id);

      const featureNames =
        await this.featureToggleLogic.findEnabledByService(communityId);
      return {
        feature_names: featureNames.map((n) => n.getValue()),
      };
    });
  }

  async setFeatureToggle(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<SetFeatureToggleRequest, BoolResponse>(
      call,
      callback,
      async (req) => {
        const dto: FeatureToggleDto = {
          featureName: new BotFeatureName(req.feature_name),
          communityId: new CommunityId(req.community_id),
          isEnabled: req.is_enabled,
        };
        const result = await this.featureToggleLogic.upsert(dto);
        return { result };
      },
    );
  }

  async getAllBotFeatures(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<Empty, GetAllBotFeaturesResponse>(
      call,
      callback,
      async (_req) => {
        const features = await this.botFeatureLogic.findAll();
        return {
          features: features.map((f) => ({
            id: f.id.getValue(),
            name: f.name.getValue(),
            description: f.description ?? "",
          })),
        };
      },
    );
  }
}
