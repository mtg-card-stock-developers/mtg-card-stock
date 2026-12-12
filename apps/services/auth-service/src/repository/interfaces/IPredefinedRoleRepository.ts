import type { PredefinedRoleDto } from "@mtg-card-stock/core/entities/dto";
import type { PredefinedRoleId } from "@mtg-card-stock/core/entities/vo";

export interface IPredefinedRoleRepository {
  findAll(): Promise<PredefinedRoleDto[]>;
  findById(id: PredefinedRoleId): Promise<PredefinedRoleDto | undefined>;
}
