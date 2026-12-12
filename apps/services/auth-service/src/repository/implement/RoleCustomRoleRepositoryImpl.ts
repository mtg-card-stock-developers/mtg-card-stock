import type { RoleCustomRoleDto } from "@mtg-card-stock/core/entities/dto";
import {
  CustomRoleId,
  RoleCustomRoleCommunityId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IRoleCustomRoleRepository } from "../interfaces/IRoleCustomRoleRepository.ts";
import { rolesCustomRoles } from "./schema.ts";

@injectable()
export class RoleCustomRoleRepositoryImpl implements IRoleCustomRoleRepository {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  async create(data: RoleCustomRoleDto): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .insert(rolesCustomRoles)
      .values({
        communityId: data.communityId.getValue(),
        roleId: data.roleId.getValue(),
        customRoleId: data.customRoleId.getValue(),
        createdAt: now,
        updatedAt: now,
      })
      .onDuplicateKeyUpdate({
        set: {
          customRoleId: data.customRoleId.getValue(),
          updatedAt: now,
          deletedAt: null,
        },
      });
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByRoleId(
    communityId: RoleCustomRoleCommunityId,
    roleId: RoleId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(rolesCustomRoles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(rolesCustomRoles.communityId, communityId.getValue()),
          eq(rolesCustomRoles.roleId, roleId.getValue()),
          isNull(rolesCustomRoles.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByCustomRoleId(
    communityId: RoleCustomRoleCommunityId,
    customRoleId: CustomRoleId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(rolesCustomRoles)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(rolesCustomRoles.communityId, communityId.getValue()),
          eq(rolesCustomRoles.customRoleId, customRoleId.getValue()),
          isNull(rolesCustomRoles.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async findByRoleId(
    communityId: RoleCustomRoleCommunityId,
    roleId: RoleId,
  ): Promise<RoleCustomRoleDto | undefined> {
    const rows = await this.activeDb
      .select({
        communityId: rolesCustomRoles.communityId,
        roleId: rolesCustomRoles.roleId,
        customRoleId: rolesCustomRoles.customRoleId,
      })
      .from(rolesCustomRoles)
      .where(
        and(
          eq(rolesCustomRoles.communityId, communityId.getValue()),
          eq(rolesCustomRoles.roleId, roleId.getValue()),
          isNull(rolesCustomRoles.deletedAt),
        ),
      )
      .limit(1);

    if (rows.length === 0) return undefined;
    const row = rows[0];
    return {
      communityId: new RoleCustomRoleCommunityId(row.communityId),
      roleId: new RoleId(row.roleId),
      customRoleId: new CustomRoleId(row.customRoleId),
    };
  }

  /**
   * 複数の roleId を一括で CustomRole マッピングに変換する (H-1 N+1 解消)。
   * inArray で単一 SELECT を発行し、communityId + roleId の組み合わせでフィルタする。
   */
  async findByRoleIds(
    communityId: RoleCustomRoleCommunityId,
    roleIds: RoleId[],
  ): Promise<RoleCustomRoleDto[]> {
    if (roleIds.length === 0) return [];
    const rows = await this.activeDb
      .select({
        communityId: rolesCustomRoles.communityId,
        roleId: rolesCustomRoles.roleId,
        customRoleId: rolesCustomRoles.customRoleId,
      })
      .from(rolesCustomRoles)
      .where(
        and(
          eq(rolesCustomRoles.communityId, communityId.getValue()),
          inArray(
            rolesCustomRoles.roleId,
            roleIds.map((id) => id.getValue()),
          ),
          isNull(rolesCustomRoles.deletedAt),
        ),
      );
    return rows.map((row) => ({
      communityId: new RoleCustomRoleCommunityId(row.communityId),
      roleId: new RoleId(row.roleId),
      customRoleId: new CustomRoleId(row.customRoleId),
    }));
  }
}
