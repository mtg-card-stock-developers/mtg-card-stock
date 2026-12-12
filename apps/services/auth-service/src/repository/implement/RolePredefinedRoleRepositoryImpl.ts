import type { RolePredefinedRoleDto } from "@mtg-card-stock/core/entities/dto";
import {
  PredefinedRoleId,
  RoleId,
  RolePredefinedRoleCommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IRolePredefinedRoleRepository } from "../interfaces/IRolePredefinedRoleRepository.ts";
import { rolesPredefinedRoles } from "./schema.ts";

@injectable()
export class RolePredefinedRoleRepositoryImpl
  implements IRolePredefinedRoleRepository
{
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async create(data: RolePredefinedRoleDto): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .insert(rolesPredefinedRoles)
      .values({
        roleId: data.roleId.getValue(),
        predefinedRolesId: data.predefinedRoleId.getValue(),
        communityId: data.communityId.getValue(),
        createdAt: now,
        updatedAt: now,
      })
      .onDuplicateKeyUpdate({
        set: {
          predefinedRolesId: data.predefinedRoleId.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByRoleId(
    communityId: RolePredefinedRoleCommunityId,
    roleId: RoleId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(rolesPredefinedRoles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(rolesPredefinedRoles.roleId, roleId.getValue()),
          eq(rolesPredefinedRoles.communityId, communityId.getValue()),
          isNull(rolesPredefinedRoles.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async findByRoleId(
    communityId: RolePredefinedRoleCommunityId,
    roleId: RoleId,
  ): Promise<RolePredefinedRoleDto | undefined> {
    const rows = await this.activeDb
      .select({
        roleId: rolesPredefinedRoles.roleId,
        predefinedRolesId: rolesPredefinedRoles.predefinedRolesId,
        communityId: rolesPredefinedRoles.communityId,
      })
      .from(rolesPredefinedRoles)
      .where(
        and(
          eq(rolesPredefinedRoles.roleId, roleId.getValue()),
          eq(rolesPredefinedRoles.communityId, communityId.getValue()),
          isNull(rolesPredefinedRoles.deletedAt),
        ),
      )
      .limit(1);

    if (rows.length === 0) return undefined;
    const row = rows[0];
    return {
      roleId: new RoleId(row.roleId),
      predefinedRoleId: new PredefinedRoleId(row.predefinedRolesId),
      communityId: new RolePredefinedRoleCommunityId(row.communityId),
    };
  }

  /**
   * 複数の roleId を一括で PredefinedRole マッピングに変換する (H-1 N+1 解消)。
   * inArray で単一 SELECT を発行し、roleId IN(?) AND communityId=? のフィルタで取得する。
   */
  async findByRoleIds(
    communityId: RolePredefinedRoleCommunityId,
    roleIds: RoleId[],
  ): Promise<RolePredefinedRoleDto[]> {
    if (roleIds.length === 0) return [];
    const rows = await this.activeDb
      .select({
        roleId: rolesPredefinedRoles.roleId,
        predefinedRolesId: rolesPredefinedRoles.predefinedRolesId,
        communityId: rolesPredefinedRoles.communityId,
      })
      .from(rolesPredefinedRoles)
      .where(
        and(
          inArray(
            rolesPredefinedRoles.roleId,
            roleIds.map((id) => id.getValue()),
          ),
          eq(rolesPredefinedRoles.communityId, communityId.getValue()),
          isNull(rolesPredefinedRoles.deletedAt),
        ),
      );
    return rows.map((row) => ({
      roleId: new RoleId(row.roleId),
      predefinedRoleId: new PredefinedRoleId(row.predefinedRolesId),
      communityId: new RolePredefinedRoleCommunityId(row.communityId),
    }));
  }
}
