import type { CustomRoleCommandDto } from "@mtg-card-stock/core/entities/dto";
import {
  CommandCategoryType,
  CommandType,
  CustomRoleCommandCommunityId,
  CustomRoleCommandIsAllow,
  CustomRoleId,
} from "@mtg-card-stock/core/entities/vo";
import { resolveDb } from "@mtg-card-stock/service-shared/database";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICustomRoleCommandRepository } from "../interfaces/ICustomRoleCommandRepository.ts";
import { customRolesCommands } from "./schema.ts";

@injectable()
export class CustomRoleCommandRepositoryImpl
  implements ICustomRoleCommandRepository
{
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  private get activeDb(): MySql2Database {
    return resolveDb(this.db);
  }

  /**
   * コマンド権限を upsert する (M-3: ON DUPLICATE KEY UPDATE によるアトミック処理)。
   * uniqueIndex (uk_custom_roles_commands) が存在する場合、競合時に isAllow / updatedAt を更新する。
   */
  async updateOrCreate(data: CustomRoleCommandDto): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .insert(customRolesCommands)
      .values({
        communityId: data.communityId.getValue(),
        customRoleId: data.customRoleId.getValue(),
        commandCategoryType: data.commandCategoryType.getValue(),
        commandType: data.commandType.getValue(),
        isAllow: data.isAllow.getValue() ? 1 : 0,
        createdAt: now,
        updatedAt: now,
      })
      .onDuplicateKeyUpdate({
        set: {
          isAllow: data.isAllow.getValue() ? 1 : 0,
          updatedAt: now,
          deletedAt: null,
        },
      });
    return (result[0].affectedRows ?? 0) > 0;
  }

  async deleteByCustomRoleId(
    communityId: CustomRoleCommandCommunityId,
    customRoleId: CustomRoleId,
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.activeDb
      .update(customRolesCommands)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(customRolesCommands.communityId, communityId.getValue()),
          eq(customRolesCommands.customRoleId, customRoleId.getValue()),
          isNull(customRolesCommands.deletedAt),
        ),
      );
    return (result[0].affectedRows ?? 0) > 0;
  }

  async findByCustomRoleIdAndCommand(
    communityId: CustomRoleCommandCommunityId,
    customRoleId: CustomRoleId,
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<CustomRoleCommandDto | undefined> {
    const rows = await this.activeDb
      .select({
        communityId: customRolesCommands.communityId,
        customRoleId: customRolesCommands.customRoleId,
        commandCategoryType: customRolesCommands.commandCategoryType,
        commandType: customRolesCommands.commandType,
        isAllow: customRolesCommands.isAllow,
      })
      .from(customRolesCommands)
      .where(
        and(
          eq(customRolesCommands.communityId, communityId.getValue()),
          eq(customRolesCommands.customRoleId, customRoleId.getValue()),
          eq(
            customRolesCommands.commandCategoryType,
            commandCategoryType.getValue(),
          ),
          eq(customRolesCommands.commandType, commandType.getValue()),
          isNull(customRolesCommands.deletedAt),
        ),
      )
      .limit(1);

    if (rows.length === 0) return undefined;
    const row = rows[0];
    return {
      communityId: new CustomRoleCommandCommunityId(row.communityId),
      customRoleId: new CustomRoleId(row.customRoleId),
      commandCategoryType: new CommandCategoryType(row.commandCategoryType),
      commandType: new CommandType(row.commandType),
      isAllow: new CustomRoleCommandIsAllow(row.isAllow === 1),
    };
  }

  async checkCommandPermission(
    customRoleIds: CustomRoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean> {
    if (customRoleIds.length === 0) {
      return false;
    }

    const rows = await this.activeDb
      .select({ id: customRolesCommands.id })
      .from(customRolesCommands)
      .where(
        and(
          inArray(
            customRolesCommands.customRoleId,
            customRoleIds.map((id) => id.getValue()),
          ),
          eq(
            customRolesCommands.commandCategoryType,
            commandCategoryType.getValue(),
          ),
          eq(customRolesCommands.commandType, commandType.getValue()),
          eq(customRolesCommands.isAllow, 1),
          isNull(customRolesCommands.deletedAt),
        ),
      )
      .limit(1);

    return rows.length > 0;
  }

  async findAllByCustomRoleId(
    communityId: CustomRoleCommandCommunityId,
    customRoleId: CustomRoleId,
  ): Promise<CustomRoleCommandDto[]> {
    const rows = await this.activeDb
      .select({
        communityId: customRolesCommands.communityId,
        customRoleId: customRolesCommands.customRoleId,
        commandCategoryType: customRolesCommands.commandCategoryType,
        commandType: customRolesCommands.commandType,
        isAllow: customRolesCommands.isAllow,
      })
      .from(customRolesCommands)
      .where(
        and(
          eq(customRolesCommands.communityId, communityId.getValue()),
          eq(customRolesCommands.customRoleId, customRoleId.getValue()),
          isNull(customRolesCommands.deletedAt),
        ),
      );
    return rows.map((row) => ({
      communityId: new CustomRoleCommandCommunityId(row.communityId),
      customRoleId: new CustomRoleId(row.customRoleId),
      commandCategoryType: new CommandCategoryType(row.commandCategoryType),
      commandType: new CommandType(row.commandType),
      isAllow: new CustomRoleCommandIsAllow(row.isAllow === 1),
    }));
  }
}
