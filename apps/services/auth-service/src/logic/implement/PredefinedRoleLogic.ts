import type {
  PredefinedRoleDto,
  RolePredefinedRoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  CommandCategoryType,
  CommandType,
  CommunityId,
  PredefinedRoleId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import { RolePredefinedRoleCommunityId } from "@mtg-card-stock/core/entities/vo";
import {
  fail,
  LogicErrorReason,
  type LogicResult,
  ok,
} from "@mtg-card-stock/core/errors";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IPredefinedRoleCommandRepository } from "../../repository/interfaces/IPredefinedRoleCommandRepository.ts";
import type { IPredefinedRoleRepository } from "../../repository/interfaces/IPredefinedRoleRepository.ts";
import type { IRolePredefinedRoleRepository } from "../../repository/interfaces/IRolePredefinedRoleRepository.ts";
import type { IPredefinedRoleLogic } from "../interfaces/IPredefinedRoleLogic.ts";

@injectable()
export class PredefinedRoleLogic
  extends BaseLogic
  implements IPredefinedRoleLogic
{
  @inject(RepoTypes.RolePredefinedRoleRepository)
  private readonly rolePredefinedRoleRepository!: IRolePredefinedRoleRepository;

  @inject(RepoTypes.PredefinedRoleCommandRepository)
  private readonly predefinedRoleCommandRepository!: IPredefinedRoleCommandRepository;

  @inject(RepoTypes.PredefinedRoleRepository)
  private readonly predefinedRoleRepository!: IPredefinedRoleRepository;

  async getAllPredefinedRoles(): Promise<PredefinedRoleDto[]> {
    return this.query("PredefinedRoleLogic.getAllPredefinedRoles", () =>
      this.predefinedRoleRepository.findAll(),
    );
  }

  async getPredefinedRoleById(
    id: PredefinedRoleId,
  ): Promise<PredefinedRoleDto | undefined> {
    return this.query("PredefinedRoleLogic.getPredefinedRoleById", () =>
      this.predefinedRoleRepository.findById(id),
    );
  }

  async bindRoleToPredefinedRole(
    roleId: RoleId,
    predefinedRoleId: PredefinedRoleId,
    communityId: CommunityId,
  ): Promise<LogicResult> {
    return this.execute(
      "PredefinedRoleLogic.bindRoleToPredefinedRole",
      async () => {
        const communityVo = new RolePredefinedRoleCommunityId(
          communityId.getValue(),
        );

        const existingBinding =
          await this.rolePredefinedRoleRepository.findByRoleId(
            communityVo,
            roleId,
          );

        if (existingBinding) {
          return fail(LogicErrorReason.PredefinedRole.ALREADY_BOUND);
        }

        const result = await this.rolePredefinedRoleRepository.create({
          roleId,
          predefinedRoleId,
          communityId: communityVo,
        });

        if (result) {
          return ok(LogicErrorReason.PredefinedRole.BOUND);
        }

        return fail(LogicErrorReason.PredefinedRole.BIND_FAILED);
      },
    );
  }

  async releaseRoleFromPredefinedRole(
    roleId: RoleId,
    communityId: CommunityId,
  ): Promise<LogicResult> {
    return this.execute(
      "PredefinedRoleLogic.releaseRoleFromPredefinedRole",
      async () => {
        const communityVo = new RolePredefinedRoleCommunityId(
          communityId.getValue(),
        );

        const predefinedRole =
          await this.rolePredefinedRoleRepository.findByRoleId(
            communityVo,
            roleId,
          );

        if (!predefinedRole) {
          return fail(LogicErrorReason.PredefinedRole.NOT_FOUND);
        }

        const result = await this.rolePredefinedRoleRepository.deleteByRoleId(
          communityVo,
          roleId,
        );

        if (result) {
          return ok(LogicErrorReason.PredefinedRole.RELEASED);
        }

        return fail(LogicErrorReason.PredefinedRole.RELEASE_FAILED);
      },
    );
  }

  async checkUserCommandPermission(
    communityId: CommunityId,
    roleIds: RoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean> {
    return this.query(
      "PredefinedRoleLogic.checkUserCommandPermission",
      async () => {
        if (roleIds.length === 0) {
          return false;
        }

        const rolePredefinedRoles =
          await this.rolePredefinedRoleRepository.findByRoleIds(
            new RolePredefinedRoleCommunityId(communityId.getValue()),
            roleIds,
          );
        const predefinedRoleIds = rolePredefinedRoles.map(
          (rpr) => rpr.predefinedRoleId,
        );

        if (predefinedRoleIds.length === 0) {
          return false;
        }

        return await this.predefinedRoleCommandRepository.checkCommandPermission(
          predefinedRoleIds,
          commandCategoryType,
          commandType,
        );
      },
    );
  }

  async getRolePredefinedRoleByRoleId(
    roleId: RoleId,
    communityId: CommunityId,
  ): Promise<RolePredefinedRoleDto | undefined> {
    return this.query("PredefinedRoleLogic.getRolePredefinedRoleByRoleId", () =>
      this.rolePredefinedRoleRepository.findByRoleId(
        new RolePredefinedRoleCommunityId(communityId.getValue()),
        roleId,
      ),
    );
  }
}
