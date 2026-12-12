import type { CommunityId } from "@mtg-card-stock/core/entities/vo";
import { BotFeatureName } from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { InternalFeatureToggleDto } from "../dto/InternalFeatureToggleDto.ts";
import type { IFeatureToggleRepository } from "../interfaces/IFeatureToggleRepository.ts";
import { botFeatures, featureToggles } from "./schema.ts";

@injectable()
export class FeatureToggleRepositoryImpl implements IFeatureToggleRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async findEnabledByService(
    communityId: CommunityId,
  ): Promise<BotFeatureName[]> {
    const rows = await this.activeDb
      .select({ name: botFeatures.name })
      .from(featureToggles)
      .innerJoin(botFeatures, eq(featureToggles.botFeatureId, botFeatures.id))
      .where(
        and(
          eq(featureToggles.communityId, communityId.getValue()),
          eq(featureToggles.isEnabled, 1),
        ),
      );
    return rows.map((r) => new BotFeatureName(r.name));
  }

  async upsert(data: InternalFeatureToggleDto): Promise<boolean> {
    const now = new Date();
    const isEnabledValue = data.isEnabled ? 1 : 0;

    await this.activeDb
      .insert(featureToggles)
      .values({
        botFeatureId: data.botFeatureId.getValue(),
        communityId: data.communityId.getValue(),
        isEnabled: isEnabledValue,
        createdAt: now,
        updatedAt: now,
      })
      .onDuplicateKeyUpdate({
        set: {
          isEnabled: isEnabledValue,
          updatedAt: now,
        },
      });
    return true;
  }

  async isEnabled(
    featureName: BotFeatureName,
    communityId: CommunityId,
  ): Promise<boolean> {
    const rows = await this.activeDb
      .select({ isEnabled: featureToggles.isEnabled })
      .from(featureToggles)
      .innerJoin(botFeatures, eq(featureToggles.botFeatureId, botFeatures.id))
      .where(
        and(
          eq(botFeatures.name, featureName.getValue()),
          eq(featureToggles.communityId, communityId.getValue()),
        ),
      )
      .limit(1);
    return rows.length > 0 && rows[0].isEnabled === 1;
  }
}
