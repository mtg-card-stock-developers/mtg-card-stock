import type {
  DeletedUserTargetDto,
  UserDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  UserClientId,
  UserCommunityId,
  UserId,
} from "@mtg-card-stock/core/entities/vo";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IUserRepository } from "../../repository/interfaces/IUserRepository.ts";
import type { IUserLogic } from "../interfaces/IUserLogic.ts";

@injectable()
export class UserLogic extends BaseLogic implements IUserLogic {
  @inject(RepoTypes.UserRepository)
  private readonly userRepository!: IUserRepository;

  async bulkCreate(data: UserDto[]): Promise<void> {
    this.validateNotEmpty(data, "users");
    this.validateNoDuplicates(
      data.map(
        (d) =>
          `${d.clientType.getValue()}:${d.clientId.getValue()}:${d.communityId.getValue()}`,
      ),
      "users",
    );
    await this.execute("UserLogic.bulkCreate", async () => {
      const existingIds = await Promise.all(
        data.map((d) => this.userRepository.getId(d)),
      );
      const newData = data.filter((_, index) => !existingIds[index]);

      if (newData.length > 0) {
        await this.userRepository.bulkCreate(newData);
      }
    });
  }

  async deleteByCommunityId(communityId: UserCommunityId): Promise<boolean> {
    return this.execute("UserLogic.deleteByCommunityId", () =>
      this.userRepository.deleteByCommunityId(communityId),
    );
  }

  async deleteByCommunityIdAndClientId(
    communityId: UserCommunityId,
    clientId: UserClientId,
  ): Promise<boolean> {
    return this.execute("UserLogic.deleteByCommunityIdAndClientId", () =>
      this.userRepository.deleteByCommunityIdAndClientId(communityId, clientId),
    );
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: UserCommunityId,
    clientIds: UserClientId[],
  ): Promise<boolean> {
    this.validateNotEmpty(clientIds, "clientIds");
    return this.execute(
      "UserLogic.deleteNotBelongByCommunityIdAndClientIds",
      () =>
        this.userRepository.deleteNotBelongByCommunityIdAndClientIds(
          communityId,
          clientIds,
        ),
    );
  }

  async getId(data: UserDto): Promise<UserId | undefined> {
    return this.query("UserLogic.getId", () => this.userRepository.getId(data));
  }

  async getIdByCommunityIdAndClientId(
    communityId: UserCommunityId,
    clientId: UserClientId,
  ): Promise<UserId | undefined> {
    return this.query("UserLogic.getIdByCommunityIdAndClientId", () =>
      this.userRepository.getIdByCommunityIdAndClientId(communityId, clientId),
    );
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<UserId[]> {
    return this.query("UserLogic.findByBatchStatusAndDeletedAt", () =>
      this.userRepository.findByBatchStatusAndDeletedAt(limit),
    );
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedUserTargetDto[]> {
    return this.query(
      "UserLogic.findDeletionTargetsByBatchStatusAndDeletedAt",
      () =>
        this.userRepository.findDeletionTargetsByBatchStatusAndDeletedAt(limit),
    );
  }

  async updateBatchStatus(id: UserId): Promise<boolean> {
    return this.execute("UserLogic.updateBatchStatus", () =>
      this.userRepository.updateBatchStatus(id),
    );
  }
}
