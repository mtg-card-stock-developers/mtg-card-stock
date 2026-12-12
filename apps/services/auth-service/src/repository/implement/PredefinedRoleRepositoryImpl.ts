import type { PredefinedRoleDto } from "@mtg-card-stock/core/entities/dto";
import {
  PredefinedRoleId,
  PredefinedRoleName,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { eq } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IPredefinedRoleRepository } from "../interfaces/IPredefinedRoleRepository.ts";
import { predefinedRoles } from "./schema.ts";

@injectable()
export class PredefinedRoleRepositoryImpl implements IPredefinedRoleRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async findAll(): Promise<PredefinedRoleDto[]> {
    const rows = await this.activeDb
      .select({
        id: predefinedRoles.id,
        name: predefinedRoles.name,
      })
      .from(predefinedRoles);

    return rows.map((row) => ({
      id: new PredefinedRoleId(row.id),
      name: new PredefinedRoleName(row.name),
    }));
  }

  async findById(id: PredefinedRoleId): Promise<PredefinedRoleDto | undefined> {
    const rows = await this.activeDb
      .select({
        id: predefinedRoles.id,
        name: predefinedRoles.name,
      })
      .from(predefinedRoles)
      .where(eq(predefinedRoles.id, id.getValue()))
      .limit(1);

    if (rows.length === 0) return undefined;
    const row = rows[0];
    return {
      id: new PredefinedRoleId(row.id),
      name: new PredefinedRoleName(row.name),
    };
  }
}
