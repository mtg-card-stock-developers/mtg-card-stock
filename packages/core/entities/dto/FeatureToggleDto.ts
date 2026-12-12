import type { BotFeatureName } from "../vo/BotFeatureName.js";
import type { CommunityId } from "../vo/CommunityId.js";

/** FeatureToggle のデータ転送オブジェクト */
export interface FeatureToggleDto {
  readonly featureName: BotFeatureName;
  readonly communityId: CommunityId;
  readonly isEnabled: boolean;
}
