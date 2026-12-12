import type { FeatureToggleDto } from "@mtg-card-stock/core/entities/dto";
import type {
  BotFeatureName,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";

export interface IFeatureToggleLogic {
  /**
   * 指定サービスで有効になっている機能名リストを返す。
   */
  findEnabledByService(communityId: CommunityId): Promise<BotFeatureName[]>;

  /**
   * 指定機能のトグルをUpsertする。
   */
  upsert(data: FeatureToggleDto): Promise<boolean>;

  /**
   * 指定機能が有効かどうかを返す。
   *
   * @internal
   * 現時点では gRPC エンドポイントとして公開されていない内部専用メソッド。
   * 将来的に `IsEnabled` RPC として公開することを想定しており、
   * その際は feature.proto への追加と FeatureHandler への実装が必要となる。
   */
  isEnabled(
    featureName: BotFeatureName,
    communityId: CommunityId,
  ): Promise<boolean>;
}
