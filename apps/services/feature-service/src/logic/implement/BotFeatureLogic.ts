import type { BotFeatureDto } from "@mtg-card-stock/core/entities/dto";
import type {
  BotFeatureId,
  BotFeatureName,
} from "@mtg-card-stock/core/entities/vo";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IBotFeatureRepository } from "../../repository/interfaces/IBotFeatureRepository.ts";
import type { IBotFeatureLogic } from "../interfaces/IBotFeatureLogic.ts";

@injectable()
export class BotFeatureLogic extends BaseLogic implements IBotFeatureLogic {
  @inject(RepoTypes.BotFeatureRepository)
  private readonly botFeatureRepository!: IBotFeatureRepository;

  async findAll(): Promise<BotFeatureDto[]> {
    return this.query("BotFeatureLogic.findAll", () =>
      this.botFeatureRepository.findAll(),
    );
  }

  async findByName(name: BotFeatureName): Promise<BotFeatureDto | undefined> {
    return this.query("BotFeatureLogic.findByName", () =>
      this.botFeatureRepository.findByName(name),
    );
  }

  async findById(id: BotFeatureId): Promise<BotFeatureDto | undefined> {
    return this.query("BotFeatureLogic.findById", () =>
      this.botFeatureRepository.findById(id),
    );
  }
}
