import type {
  BotFeatureName,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import type { InternalFeatureToggleDto } from "../dto/InternalFeatureToggleDto.ts";

export interface IFeatureToggleRepository {
  /**
   * 指定サービスのONになっている機能名リストを返す。
   * レコードが存在しない機能は OFF とみなす（デフォルトOFFポリシー）。
   */
  findEnabledByService(communityId: CommunityId): Promise<BotFeatureName[]>;

  /**
   * 指定機能のトグルをUpsertする。
   * botFeatureId は呼び出し元（Logic 層）で解決済みであること。
   * @returns true=更新/挿入成功
   */
  upsert(data: InternalFeatureToggleDto): Promise<boolean>;

  /**
   * 指定機能が有効かどうかを返す。レコードなし = false。
   */
  isEnabled(
    featureName: BotFeatureName,
    communityId: CommunityId,
  ): Promise<boolean>;
}
