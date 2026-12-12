import type { CustomRoleDto } from "@mtg-card-stock/core/entities/dto";
import type {
  CustomRoleCommunityId,
  CustomRoleId,
  CustomRoleName,
} from "@mtg-card-stock/core/entities/vo";

export interface ICustomRoleRepository {
  create(
    communityId: CustomRoleCommunityId,
    name: CustomRoleName,
  ): Promise<CustomRoleId | undefined>;
  deleteById(id: CustomRoleId): Promise<boolean>;
  findById(id: CustomRoleId): Promise<CustomRoleDto | undefined>;
  findByName(
    communityId: CustomRoleCommunityId,
    name: CustomRoleName,
  ): Promise<CustomRoleDto | undefined>;
  findAllByCommunityId(
    communityId: CustomRoleCommunityId,
  ): Promise<CustomRoleDto[]>;
}
