import type {
  CommandCategoryType,
  CommandType,
  PredefinedRoleId,
} from "@mtg-card-stock/core/entities/vo";

export interface IPredefinedRoleCommandRepository {
  checkCommandPermission(
    predefinedRoleIds: PredefinedRoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean>;
}
