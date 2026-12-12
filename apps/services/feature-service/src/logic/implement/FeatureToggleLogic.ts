import type { FeatureToggleDto } from "@mtg-card-stock/core/entities/dto";
import type {
  BotFeatureName,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { NotFoundError } from "@mtg-card-stock/core/errors";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { InternalFeatureToggleDto } from "../../repository/dto/InternalFeatureToggleDto.ts";
import type { IBotFeatureRepository } from "../../repository/interfaces/IBotFeatureRepository.ts";
import type { IFeatureToggleRepository } from "../../repository/interfaces/IFeatureToggleRepository.ts";
import type { IFeatureToggleLogic } from "../interfaces/IFeatureToggleLogic.ts";

@injectable()
export class FeatureToggleLogic
  extends BaseLogic
  implements IFeatureToggleLogic
{
  @inject(RepoTypes.FeatureToggleRepository)
  private readonly featureToggleRepository!: IFeatureToggleRepository;

  @inject(RepoTypes.BotFeatureRepository)
  private readonly botFeatureRepository!: IBotFeatureRepository;

  async findEnabledByService(
    communityId: CommunityId,
  ): Promise<BotFeatureName[]> {
    return this.query("FeatureToggleLogic.findEnabledByService", () =>
      this.featureToggleRepository.findEnabledByService(communityId),
    );
  }

  async upsert(data: FeatureToggleDto): Promise<boolean> {
    return this.execute("FeatureToggleLogic.upsert", async () => {
      // Logic 層で botFeatureId を解決し、Repository 内の N+1 SELECT を排除する
      const feature = await this.botFeatureRepository.findByName(
        data.featureName,
      );
      if (!feature) {
        throw new NotFoundError(
          `BotFeature not found: ${data.featureName.getValue()}`,
        );
      }

      const internal: InternalFeatureToggleDto = {
        botFeatureId: feature.id,
        communityId: data.communityId,
        isEnabled: data.isEnabled,
      };
      return this.featureToggleRepository.upsert(internal);
    });
  }

  /**
   * @internal 現時点では gRPC 未公開。将来的に `IsEnabled` RPC として公開することを想定。
   */
  async isEnabled(
    featureName: BotFeatureName,
    communityId: CommunityId,
  ): Promise<boolean> {
    return this.query("FeatureToggleLogic.isEnabled", () =>
      this.featureToggleRepository.isEnabled(featureName, communityId),
    );
  }
}
