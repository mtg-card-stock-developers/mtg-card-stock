import type {
  CommandCategoryType,
  CommandType,
  PredefinedRoleId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, inArray } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IPredefinedRoleCommandRepository } from "../interfaces/IPredefinedRoleCommandRepository.ts";
import { predefinedRolesCommands } from "./schema.ts";

@injectable()
export class PredefinedRoleCommandRepositoryImpl
  implements IPredefinedRoleCommandRepository
{
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async checkCommandPermission(
    predefinedRoleIds: PredefinedRoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean> {
    if (predefinedRoleIds.length === 0) {
      return false;
    }

    const rows = await this.activeDb
      .select({ predefinedRolesId: predefinedRolesCommands.predefinedRolesId })
      .from(predefinedRolesCommands)
      .where(
        and(
          inArray(
            predefinedRolesCommands.predefinedRolesId,
            predefinedRoleIds.map((id) => id.getValue()),
          ),
          eq(
            predefinedRolesCommands.commandCategoryType,
            commandCategoryType.getValue(),
          ),
          eq(predefinedRolesCommands.commandType, commandType.getValue()),
          eq(predefinedRolesCommands.isAllow, 1),
        ),
      )
      .limit(1);

    return rows.length > 0;
  }
}
