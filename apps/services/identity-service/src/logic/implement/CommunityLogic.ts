import type {
  CommunityDto,
  DeletedCommunityTargetDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  CommunityClientId,
  CommunityClientType,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { AlreadyExistsError } from "@mtg-card-stock/core/errors";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { ICommunityRepository } from "../../repository/interfaces/ICommunityRepository.ts";
import type { ICommunityLogic } from "../interfaces/ICommunityLogic.ts";

@injectable()
export class CommunityLogic extends BaseLogic implements ICommunityLogic {
  @inject(RepoTypes.CommunityRepository)
  private readonly communityRepository!: ICommunityRepository;

  async create(data: CommunityDto): Promise<CommunityId> {
    return this.execute("CommunityLogic.create", async () => {
      const existingId = await this.communityRepository.getId(data);
      if (existingId) {
        throw new AlreadyExistsError(
          `Community already exists for client ${data.clientId.getValue()}`,
        );
      }
      return this.communityRepository.create(data);
    });
  }

  async delete(data: CommunityDto): Promise<boolean> {
    return this.execute("CommunityLogic.delete", () =>
      this.communityRepository.delete(data),
    );
  }

  async getId(data: CommunityDto): Promise<CommunityId | undefined> {
    return this.query("CommunityLogic.getId", () =>
      this.communityRepository.getId(data),
    );
  }

  async findClientIdsNotIn(
    clientType: CommunityClientType,
    clientIds: CommunityClientId[],
  ): Promise<CommunityClientId[]> {
    return this.query("CommunityLogic.findClientIdsNotIn", () =>
      this.communityRepository.findClientIdsNotIn(clientType, clientIds),
    );
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<CommunityId[]> {
    return this.query("CommunityLogic.findByBatchStatusAndDeletedAt", () =>
      this.communityRepository.findByBatchStatusAndDeletedAt(limit),
    );
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedCommunityTargetDto[]> {
    return this.query(
      "CommunityLogic.findDeletionTargetsByBatchStatusAndDeletedAt",
      () =>
        this.communityRepository.findDeletionTargetsByBatchStatusAndDeletedAt(
          limit,
        ),
    );
  }

  async updateBatchStatus(id: CommunityId): Promise<boolean> {
    return this.execute("CommunityLogic.updateBatchStatus", () =>
      this.communityRepository.updateBatchStatus(id),
    );
  }
}
