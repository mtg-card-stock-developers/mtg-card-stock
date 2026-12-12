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
import type { IFeatureServiceClient } from "../interfaces/IFeatureServiceClient.ts";

@injectable()
export class FeatureServiceClient
  extends BaseGrpcClient
  implements IFeatureServiceClient
{
  @inject(CommonTypes.ServerConfig)
  private readonly config!: ServerConfig & GrpcConfig;

  protected getConnectionOptions(): GrpcClientConnectionOptions {
    return {
      protoFile: "feature",
      packageName: "mtg_card_stock.feature",
      serviceName: "FeatureService",
      targetUrl: this.config.featureServiceUrl,
      useTls: this.config.useTls,
    };
  }

  async getEnabledFeatures(communityId: number): Promise<string[]> {
    const res = await this.callUnary<object, { feature_names: string[] }>(
      "GetEnabledFeatures",
      {
        community_id: communityId,
      },
    );
    return res.feature_names ?? [];
  }

  async setFeatureToggle(
    communityId: number,
    featureName: string,
    isEnabled: boolean,
  ): Promise<boolean> {
    const res = await this.callUnary<object, { result: boolean }>(
      "SetFeatureToggle",
      {
        feature_name: featureName,
        community_id: communityId,
        is_enabled: isEnabled,
      },
    );
    return res.result;
  }

  async getAllBotFeatures(): Promise<
    { id: number; name: string; description: string }[]
  > {
    const res = await this.callUnary<
      object,
      { features: { id: number; name: string; description: string }[] }
    >("GetAllBotFeatures", {});
    return res.features ?? [];
  }
}
