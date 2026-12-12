import type { BotFeatureId } from "../vo/BotFeatureId.js";
import type { BotFeatureName } from "../vo/BotFeatureName.js";

/** BotFeature のデータ転送オブジェクト */
export interface BotFeatureDto {
  readonly id: BotFeatureId;
  readonly name: BotFeatureName;
  readonly description: string | null;
}
