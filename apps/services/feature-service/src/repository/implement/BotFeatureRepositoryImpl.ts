import type { BotFeatureDto } from "@mtg-card-stock/core/entities/dto";
import { BotFeatureId, BotFeatureName } from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { eq } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IBotFeatureRepository } from "../interfaces/IBotFeatureRepository.ts";
import { botFeatures } from "./schema.ts";

@injectable()
export class BotFeatureRepositoryImpl implements IBotFeatureRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async findAll(): Promise<BotFeatureDto[]> {
    const rows = await this.activeDb.select().from(botFeatures);
    return rows.map((r) => ({
      id: new BotFeatureId(r.id),
      name: new BotFeatureName(r.name),
      description: r.description ?? null,
    }));
  }

  async findByName(name: BotFeatureName): Promise<BotFeatureDto | undefined> {
    const rows = await this.activeDb
      .select()
      .from(botFeatures)
      .where(eq(botFeatures.name, name.getValue()))
      .limit(1);
    if (rows.length === 0) return undefined;
    const r = rows[0];
    return {
      id: new BotFeatureId(r.id),
      name: new BotFeatureName(r.name),
      description: r.description ?? null,
    };
  }

  async findById(id: BotFeatureId): Promise<BotFeatureDto | undefined> {
    const rows = await this.activeDb
      .select()
      .from(botFeatures)
      .where(eq(botFeatures.id, id.getValue()))
      .limit(1);
    if (rows.length === 0) return undefined;
    const r = rows[0];
    return {
      id: new BotFeatureId(r.id),
      name: new BotFeatureName(r.name),
      description: r.description ?? null,
    };
  }
}
