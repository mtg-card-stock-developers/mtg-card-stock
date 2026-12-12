import { CommandsConst } from "@mtg-card-stock/core/entities/constants";
import type {
  CustomRoleCommandDto,
  CustomRoleDto,
  RoleCustomRoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  CommunityId,
  CustomRoleId,
  CustomRoleName,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import {
  CommandCategoryType,
  CommandType,
  CustomRoleCommandCommunityId,
  CustomRoleCommandIsAllow,
  CustomRoleCommunityId,
  RoleCustomRoleCommunityId,
} from "@mtg-card-stock/core/entities/vo";
import {
  fail,
  LogicErrorReason,
  type LogicResult,
  ok,
} from "@mtg-card-stock/core/errors";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICustomRoleCommandRepository } from "../../repository/interfaces/ICustomRoleCommandRepository.ts";
import type { ICustomRoleRepository } from "../../repository/interfaces/ICustomRoleRepository.ts";
import type { IRoleCustomRoleRepository } from "../../repository/interfaces/IRoleCustomRoleRepository.ts";
import type { ICustomRoleLogic } from "../interfaces/ICustomRoleLogic.ts";

@injectable()
export class CustomRoleLogic extends BaseLogic implements ICustomRoleLogic {
  @inject(RepoTypes.CustomRoleRepository)
  private readonly customRoleRepository!: ICustomRoleRepository;

  @inject(RepoTypes.RoleCustomRoleRepository)
  private readonly roleCustomRoleRepository!: IRoleCustomRoleRepository;

  @inject(RepoTypes.CustomRoleCommandRepository)
  private readonly customRoleCommandRepository!: ICustomRoleCommandRepository;

  async getAllCustomRoles(communityId: CommunityId): Promise<CustomRoleDto[]> {
    return this.query("CustomRoleLogic.getAllCustomRoles", () =>
      this.customRoleRepository.findAllByCommunityId(
        new CustomRoleCommunityId(communityId.getValue()),
      ),
    );
  }

  async getCustomRoleByName(
    communityId: CommunityId,
    name: CustomRoleName,
  ): Promise<CustomRoleDto | undefined> {
    return this.query("CustomRoleLogic.getCustomRoleByName", () =>
      this.customRoleRepository.findByName(
        new CustomRoleCommunityId(communityId.getValue()),
        name,
      ),
    );
  }

  async getCommandPermissionsByCustomRoleId(
    communityId: CommunityId,
    customRoleId: CustomRoleId,
  ): Promise<CustomRoleCommandDto[]> {
    return this.query(
      "CustomRoleLogic.getCommandPermissionsByCustomRoleId",
      () =>
        this.customRoleCommandRepository.findAllByCustomRoleId(
          new CustomRoleCommandCommunityId(communityId.getValue()),
          customRoleId,
        ),
    );
  }

  async getCustomRoleById(
    customRoleId: CustomRoleId,
  ): Promise<CustomRoleDto | undefined> {
    return this.query("CustomRoleLogic.getCustomRoleById", () =>
      this.customRoleRepository.findById(customRoleId),
    );
  }

  async getRoleCustomRoleByRoleId(
    roleId: RoleId,
    communityId: CommunityId,
  ): Promise<RoleCustomRoleDto | undefined> {
    return this.query("CustomRoleLogic.getRoleCustomRoleByRoleId", () =>
      this.roleCustomRoleRepository.findByRoleId(
        new RoleCustomRoleCommunityId(communityId.getValue()),
        roleId,
      ),
    );
  }

  async createCustomRole(
    communityId: CommunityId,
    name: CustomRoleName,
  ): Promise<LogicResult> {
    return this.execute("CustomRoleLogic.createCustomRole", async () => {
      const existingCustomRole = await this.customRoleRepository.findByName(
        new CustomRoleCommunityId(communityId.getValue()),
        name,
      );

      if (existingCustomRole) {
        return fail(LogicErrorReason.CustomRole.ALREADY_EXISTS);
      }

      const customRoleId = await this.customRoleRepository.create(
        new CustomRoleCommunityId(communityId.getValue()),
        name,
      );

      if (!customRoleId) {
        return fail(LogicErrorReason.CustomRole.CREATE_FAILED);
      }

      const customRoleCommandCommunityId = new CustomRoleCommandCommunityId(
        communityId.getValue(),
      );

      await Promise.all(
        CommandsConst.Commands.map((command) =>
          this.customRoleCommandRepository.updateOrCreate({
            communityId: customRoleCommandCommunityId,
            customRoleId,
            commandCategoryType: new CommandCategoryType(
              command.commandCategoryType,
            ),
            commandType: new CommandType(command.commandType),
            isAllow: new CustomRoleCommandIsAllow(false),
          }),
        ),
      );

      return ok(LogicErrorReason.CustomRole.CREATED);
    });
  }

  async deleteCustomRole(
    communityId: CommunityId,
    id: CustomRoleId,
  ): Promise<LogicResult> {
    return this.execute("CustomRoleLogic.deleteCustomRole", async () => {
      const customRole = await this.customRoleRepository.findById(id);

      if (!customRole) {
        return fail(LogicErrorReason.CustomRole.NOT_FOUND);
      }

      await this.customRoleCommandRepository.deleteByCustomRoleId(
        new CustomRoleCommandCommunityId(communityId.getValue()),
        id,
      );

      await this.roleCustomRoleRepository.deleteByCustomRoleId(
        new RoleCustomRoleCommunityId(communityId.getValue()),
        id,
      );

      const result = await this.customRoleRepository.deleteById(id);

      if (result) {
        return ok(LogicErrorReason.CustomRole.DELETED);
      }

      return fail(LogicErrorReason.CustomRole.DELETE_FAILED);
    });
  }

  async bindRoleToCustomRole(
    communityId: CommunityId,
    roleId: RoleId,
    customRoleId: CustomRoleId,
  ): Promise<LogicResult> {
    return this.execute("CustomRoleLogic.bindRoleToCustomRole", async () => {
      const customRole = await this.customRoleRepository.findById(customRoleId);
      if (!customRole) {
        return fail(LogicErrorReason.CustomRole.NOT_FOUND);
      }

      const communityVo = new RoleCustomRoleCommunityId(communityId.getValue());

      const existingBinding = await this.roleCustomRoleRepository.findByRoleId(
        communityVo,
        roleId,
      );

      if (existingBinding) {
        return fail(LogicErrorReason.RoleCustomRole.ALREADY_BOUND);
      }

      const result = await this.roleCustomRoleRepository.create({
        communityId: communityVo,
        roleId,
        customRoleId,
      });

      if (result) {
        return ok(LogicErrorReason.RoleCustomRole.BOUND);
      }

      return fail(LogicErrorReason.RoleCustomRole.BIND_FAILED);
    });
  }

  async releaseRoleFromCustomRole(
    communityId: CommunityId,
    roleId: RoleId,
  ): Promise<LogicResult> {
    return this.execute(
      "CustomRoleLogic.releaseRoleFromCustomRole",
      async () => {
        const existingBinding =
          await this.roleCustomRoleRepository.findByRoleId(
            new RoleCustomRoleCommunityId(communityId.getValue()),
            roleId,
          );

        if (!existingBinding) {
          return fail(LogicErrorReason.RoleCustomRole.NOT_BOUND);
        }

        const result = await this.roleCustomRoleRepository.deleteByRoleId(
          new RoleCustomRoleCommunityId(communityId.getValue()),
          roleId,
        );

        if (result) {
          return ok(LogicErrorReason.RoleCustomRole.RELEASED);
        }

        return fail(LogicErrorReason.RoleCustomRole.RELEASE_FAILED);
      },
    );
  }

  async updateCommandPermission(
    communityId: CommunityId,
    customRoleId: CustomRoleId,
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
    isAllow: CustomRoleCommandIsAllow,
  ): Promise<LogicResult> {
    return this.execute("CustomRoleLogic.updateCommandPermission", async () => {
      const customRole = await this.customRoleRepository.findById(customRoleId);

      if (!customRole) {
        return fail(LogicErrorReason.CustomRole.NOT_FOUND);
      }

      const result = await this.customRoleCommandRepository.updateOrCreate({
        communityId: new CustomRoleCommandCommunityId(communityId.getValue()),
        customRoleId,
        commandCategoryType,
        commandType,
        isAllow,
      });

      if (result) {
        return ok(
          isAllow.getValue()
            ? LogicErrorReason.CommandPermission.ALLOWED
            : LogicErrorReason.CommandPermission.DENIED,
        );
      }

      return fail(LogicErrorReason.CommandPermission.UPDATE_FAILED);
    });
  }

  async checkUserCommandPermission(
    communityId: CommunityId,
    roleIds: RoleId[],
    commandCategoryType: CommandCategoryType,
    commandType: CommandType,
  ): Promise<boolean> {
    return this.query(
      "CustomRoleLogic.checkUserCommandPermission",
      async () => {
        if (roleIds.length === 0) {
          return false;
        }

        const roleCustomRoles =
          await this.roleCustomRoleRepository.findByRoleIds(
            new RoleCustomRoleCommunityId(communityId.getValue()),
            roleIds,
          );
        const customRoleIds = roleCustomRoles.map((rc) => rc.customRoleId);

        if (customRoleIds.length === 0) {
          return false;
        }

        return await this.customRoleCommandRepository.checkCommandPermission(
          customRoleIds,
          commandCategoryType,
          commandType,
        );
      },
    );
  }
}
