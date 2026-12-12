import type { CustomRoleDto } from "@mtg-card-stock/core/entities/dto";
import {
  CustomRoleCommunityId,
  CustomRoleId,
  CustomRoleName,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, isNull } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICustomRoleRepository } from "../interfaces/ICustomRoleRepository.ts";
import { customRoles } from "./schema.ts";

@injectable()
export class CustomRoleRepositoryImpl implements ICustomRoleRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async create(
    communityId: CustomRoleCommunityId,
    name: CustomRoleName,
  ): Promise<CustomRoleId | undefined> {
    const now = new Date();
    const result = await this.activeDb.insert(customRoles).values({
      communityId: communityId.getValue(),
      name: name.getValue(),
      createdAt: now,
      updatedAt: now,
    });
    const insertId = result[0].insertId;
    return insertId ? new CustomRoleId(insertId) : undefined;
  }

  async deleteById(id: CustomRoleId): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(customRoles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(eq(customRoles.id, id.getValue()), isNull(customRoles.deletedAt)),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async findById(id: CustomRoleId): Promise<CustomRoleDto | undefined> {
    const rows = await this.activeDb
      .select({
        id: customRoles.id,
        communityId: customRoles.communityId,
        name: customRoles.name,
      })
      .from(customRoles)
      .where(
        and(eq(customRoles.id, id.getValue()), isNull(customRoles.deletedAt)),
      )
      .limit(1);

    if (rows.length === 0) return undefined;
    const row = rows[0];
    return {
      id: new CustomRoleId(row.id),
      communityId: new CustomRoleCommunityId(row.communityId),
      name: new CustomRoleName(row.name),
    };
  }

  async findByName(
    communityId: CustomRoleCommunityId,
    name: CustomRoleName,
  ): Promise<CustomRoleDto | undefined> {
    const rows = await this.activeDb
      .select({
        id: customRoles.id,
        communityId: customRoles.communityId,
        name: customRoles.name,
      })
      .from(customRoles)
      .where(
        and(
          eq(customRoles.communityId, communityId.getValue()),
          eq(customRoles.name, name.getValue()),
          isNull(customRoles.deletedAt),
        ),
      )
      .limit(1);

    if (rows.length === 0) return undefined;
    const row = rows[0];
    return {
      id: new CustomRoleId(row.id),
      communityId: new CustomRoleCommunityId(row.communityId),
      name: new CustomRoleName(row.name),
    };
  }

  async findAllByCommunityId(
    communityId: CustomRoleCommunityId,
  ): Promise<CustomRoleDto[]> {
    const rows = await this.activeDb
      .select({
        id: customRoles.id,
        communityId: customRoles.communityId,
        name: customRoles.name,
      })
      .from(customRoles)
      .where(
        and(
          eq(customRoles.communityId, communityId.getValue()),
          isNull(customRoles.deletedAt),
        ),
      );
    return rows.map((row) => ({
      id: new CustomRoleId(row.id),
      communityId: new CustomRoleCommunityId(row.communityId),
      name: new CustomRoleName(row.name),
    }));
  }
}
