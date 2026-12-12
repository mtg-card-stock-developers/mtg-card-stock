import type { BotFeatureDto } from "@mtg-card-stock/core/entities/dto";
import type {
  BotFeatureId,
  BotFeatureName,
} from "@mtg-card-stock/core/entities/vo";

export interface IBotFeatureRepository {
  findAll(): Promise<BotFeatureDto[]>;
  findByName(name: BotFeatureName): Promise<BotFeatureDto | undefined>;
  findById(id: BotFeatureId): Promise<BotFeatureDto | undefined>;
}
