import type { CustomRoleCommandDto } from "@mtg-card-stock/core/entities/dto";
import type {
  CommandCategoryType,
  CommandType,
  CustomRoleCommandCommunityId,
  CustomRoleId,
} from "@mtg-card-stock/core/entities/vo";

export interface ICustomRoleCommandRepository {
  updateOrCreate(data: CustomRoleCommandDto): Promise<boolean>;
  deleteByCustomRoleId(
    communityId: CustomRoleCommandCommunityId,
    customRoleId: CustomRoleId,
  ): Promise<boolean>;
  findByCustomRoleIdAndCommand(
    communityId: CustomRoleCommandCommunityId,
    customRoleId: CustomRoleId,
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<CustomRoleCommandDto | undefined>;
  checkCommandPermission(
    customRoleIds: CustomRoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean>;
  findAllByCustomRoleId(
    communityId: CustomRoleCommandCommunityId,
    customRoleId: CustomRoleId,
  ): Promise<CustomRoleCommandDto[]>;
}
