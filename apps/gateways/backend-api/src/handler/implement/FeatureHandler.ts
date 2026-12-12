import "reflect-metadata";
import * as grpc from "@grpc/grpc-js";
import type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";
import { handleGrpcCall } from "@mtg-card-stock/service-shared/grpc";
import { inject, injectable } from "inversify";
import type { IFeatureServiceClient } from "../../client/interfaces/IFeatureServiceClient.ts";
import {
  ClientTypes,
  CommonTypes,
} from "../../infrastructure/config/DIContainerTypes.ts";
import type { ServerConfig } from "../../infrastructure/config/Loaders.ts";
import type { IFeatureHandler } from "../interfaces/IFeatureHandler.ts";

const GATEWAY_OPTS = { isGateway: true } as const;

@injectable()
export class FeatureHandler implements IFeatureHandler {
  @inject(ClientTypes.FeatureServiceClient)
  private readonly featureServiceClient!: IFeatureServiceClient;

  @inject(CommonTypes.ServerConfig)
  private readonly config!: ServerConfig;

  async getEnabledFeatures(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      { community_id: number },
      { feature_names: string[] }
    >(
      call,
      callback,
      async (req) => {
        const { community_id } = req;
        const featureNames =
          await this.featureServiceClient.getEnabledFeatures(community_id);
        return { feature_names: featureNames };
      },
      GATEWAY_OPTS,
    );
  }

  async setFeatureToggle(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      {
        community_id: number;
        feature_name: string;
        is_enabled: boolean;
      },
      { success: boolean }
    >(
      call,
      callback,
      async (req) => {
        const apiKey = call.metadata.get("x-api-key");
        if (
          !this.config.adminApiKey ||
          !apiKey ||
          apiKey.length === 0 ||
          apiKey[0] !== this.config.adminApiKey
        ) {
          const error = new Error(
            "Invalid or missing API Key",
          ) as grpc.ServiceError;
          error.code = grpc.status.PERMISSION_DENIED;
          throw error;
        }

        const { community_id, feature_name, is_enabled } = req;
        const success = await this.featureServiceClient.setFeatureToggle(
          community_id,
          feature_name,
          is_enabled,
        );
        return { success };
      },
      GATEWAY_OPTS,
    );
  }

  async getAllBotFeatures(
    call: grpc.ServerUnaryCall<GrpcRequest, GrpcResponse>,
    callback: grpc.sendUnaryData<GrpcResponse>,
  ): Promise<void> {
    return handleGrpcCall<
      object,
      { features: { id: number; name: string; description: string }[] }
    >(
      call,
      callback,
      async () => {
        const features = await this.featureServiceClient.getAllBotFeatures();
        return { features };
      },
      GATEWAY_OPTS,
    );
  }

  getRpcMap(): Record<string, keyof IFeatureHandler> {
    return {
      GetEnabledFeatures: "getEnabledFeatures",
      SetFeatureToggle: "setFeatureToggle",
      GetAllBotFeatures: "getAllBotFeatures",
    };
  }
}
