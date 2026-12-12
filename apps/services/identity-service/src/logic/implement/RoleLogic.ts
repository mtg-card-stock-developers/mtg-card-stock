import type {
  DeletedRoleTargetDto,
  RoleDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  RoleClientId,
  RoleCommunityId,
  RoleId,
} from "@mtg-card-stock/core/entities/vo";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IRoleRepository } from "../../repository/interfaces/IRoleRepository.ts";
import type { IRoleLogic } from "../interfaces/IRoleLogic.ts";

@injectable()
export class RoleLogic extends BaseLogic implements IRoleLogic {
  @inject(RepoTypes.RoleRepository)
  private readonly roleRepository!: IRoleRepository;

  async bulkCreate(data: RoleDto[]): Promise<void> {
    this.validateNotEmpty(data, "roles");
    this.validateNoDuplicates(
      data.map(
        (d) =>
          `${d.clientType.getValue()}:${d.clientId.getValue()}:${d.communityId.getValue()}`,
      ),
      "roles",
    );
    await this.execute("RoleLogic.bulkCreate", async () => {
      const existingIds = await Promise.all(
        data.map((d) => this.roleRepository.getId(d)),
      );
      const newData = data.filter((_, index) => !existingIds[index]);

      if (newData.length > 0) {
        await this.roleRepository.bulkCreate(newData);
      }
    });
  }

  async deleteByCommunityId(communityId: RoleCommunityId): Promise<boolean> {
    return this.execute("RoleLogic.deleteByCommunityId", () =>
      this.roleRepository.deleteByCommunityId(communityId),
    );
  }

  async deleteByCommunityIdAndClientId(
    communityId: RoleCommunityId,
    clientId: RoleClientId,
  ): Promise<boolean> {
    return this.execute("RoleLogic.deleteByCommunityIdAndClientId", () =>
      this.roleRepository.deleteByCommunityIdAndClientId(communityId, clientId),
    );
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: RoleCommunityId,
    clientIds: RoleClientId[],
  ): Promise<boolean> {
    this.validateNotEmpty(clientIds, "clientIds");
    return this.execute(
      "RoleLogic.deleteNotBelongByCommunityIdAndClientIds",
      () =>
        this.roleRepository.deleteNotBelongByCommunityIdAndClientIds(
          communityId,
          clientIds,
        ),
    );
  }

  async getId(data: RoleDto): Promise<RoleId | undefined> {
    return this.query("RoleLogic.getId", () => this.roleRepository.getId(data));
  }

  async getIdByCommunityIdAndClientId(
    communityId: RoleCommunityId,
    clientId: RoleClientId,
  ): Promise<RoleId | undefined> {
    return this.query("RoleLogic.getIdByCommunityIdAndClientId", () =>
      this.roleRepository.getIdByCommunityIdAndClientId(communityId, clientId),
    );
  }

  async getClientIdById(id: RoleId): Promise<RoleClientId | undefined> {
    return this.query("RoleLogic.getClientIdById", () =>
      this.roleRepository.getClientIdById(id),
    );
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<RoleId[]> {
    return this.query("RoleLogic.findByBatchStatusAndDeletedAt", () =>
      this.roleRepository.findByBatchStatusAndDeletedAt(limit),
    );
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedRoleTargetDto[]> {
    return this.query(
      "RoleLogic.findDeletionTargetsByBatchStatusAndDeletedAt",
      () =>
        this.roleRepository.findDeletionTargetsByBatchStatusAndDeletedAt(limit),
    );
  }

  async updateBatchStatus(id: RoleId): Promise<boolean> {
    return this.execute("RoleLogic.updateBatchStatus", () =>
      this.roleRepository.updateBatchStatus(id),
    );
  }
}
