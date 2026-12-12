import type {
  BotFeatureId,
  BotFeatureName,
  Primitive,
} from "@mtg-card-stock/core/entities/vo";

export type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";

export type Empty = Record<string, never>;

export interface BoolResponse {
  result: boolean;
}

export interface GetEnabledFeaturesRequest {
  community_id: number;
}

export interface GetEnabledFeaturesResponse {
  feature_names: Primitive<BotFeatureName>[];
}

export interface SetFeatureToggleRequest {
  feature_name: Primitive<BotFeatureName>;
  community_id: number;
  is_enabled: boolean;
}

export interface BotFeatureMessage {
  id: Primitive<BotFeatureId>;
  name: Primitive<BotFeatureName>;
  description: string;
}

export interface GetAllBotFeaturesResponse {
  features: BotFeatureMessage[];
}
