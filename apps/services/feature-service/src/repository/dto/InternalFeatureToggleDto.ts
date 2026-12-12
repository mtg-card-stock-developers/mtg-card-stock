import type {
  BotFeatureId,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";

/**
 * feature-service 内部でのみ使用する FeatureToggle upsert 用 DTO。
 * botFeatureId を Logic 層で解決済みの状態で Repository に渡すことで、
 * Repository 内での N+1 SELECT を排除する。
 */
export interface InternalFeatureToggleDto {
  readonly botFeatureId: BotFeatureId;
  readonly communityId: CommunityId;
  readonly isEnabled: boolean;
}
