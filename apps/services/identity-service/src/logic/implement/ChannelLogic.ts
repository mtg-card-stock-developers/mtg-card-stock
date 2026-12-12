import type {
  ChannelDto,
  DeletedChannelTargetDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  ChannelClientId,
  ChannelCommunityId,
  ChannelId,
} from "@mtg-card-stock/core/entities/vo";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IChannelRepository } from "../../repository/interfaces/IChannelRepository.ts";
import type { IChannelLogic } from "../interfaces/IChannelLogic.ts";

@injectable()
export class ChannelLogic extends BaseLogic implements IChannelLogic {
  @inject(RepoTypes.ChannelRepository)
  private readonly channelRepository!: IChannelRepository;

  async bulkCreate(data: ChannelDto[]): Promise<void> {
    this.validateNotEmpty(data, "channels");
    this.validateNoDuplicates(
      data.map(
        (d) =>
          `${d.clientType.getValue()}:${d.clientId.getValue()}:${d.communityId.getValue()}`,
      ),
      "channels",
    );
    await this.execute("ChannelLogic.bulkCreate", async () => {
      const existingIds = await Promise.all(
        data.map((d) => this.channelRepository.getId(d)),
      );
      const newData = data.filter((_, index) => !existingIds[index]);

      if (newData.length > 0) {
        await this.channelRepository.bulkCreate(newData);
      }
    });
  }

  async deleteByCommunityId(communityId: ChannelCommunityId): Promise<boolean> {
    return this.execute("ChannelLogic.deleteByCommunityId", () =>
      this.channelRepository.deleteByCommunityId(communityId),
    );
  }

  async deleteByCommunityIdAndClientId(
    communityId: ChannelCommunityId,
    clientId: ChannelClientId,
  ): Promise<boolean> {
    return this.execute("ChannelLogic.deleteByCommunityIdAndClientId", () =>
      this.channelRepository.deleteByCommunityIdAndClientId(
        communityId,
        clientId,
      ),
    );
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: ChannelCommunityId,
    clientIds: ChannelClientId[],
  ): Promise<boolean> {
    this.validateNotEmpty(clientIds, "clientIds");
    return this.execute(
      "ChannelLogic.deleteNotBelongByCommunityIdAndClientIds",
      () =>
        this.channelRepository.deleteNotBelongByCommunityIdAndClientIds(
          communityId,
          clientIds,
        ),
    );
  }

  async getId(data: ChannelDto): Promise<ChannelId | undefined> {
    return this.query("ChannelLogic.getId", () =>
      this.channelRepository.getId(data),
    );
  }

  async getIdByCommunityIdAndClientId(
    communityId: ChannelCommunityId,
    clientId: ChannelClientId,
  ): Promise<ChannelId | undefined> {
    return this.query("ChannelLogic.getIdByCommunityIdAndClientId", () =>
      this.channelRepository.getIdByCommunityIdAndClientId(
        communityId,
        clientId,
      ),
    );
  }

  async getClientIdById(id: ChannelId): Promise<ChannelClientId | undefined> {
    return this.query("ChannelLogic.getClientIdById", () =>
      this.channelRepository.getClientIdById(id),
    );
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<ChannelId[]> {
    return this.query("ChannelLogic.findByBatchStatusAndDeletedAt", () =>
      this.channelRepository.findByBatchStatusAndDeletedAt(limit),
    );
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedChannelTargetDto[]> {
    return this.query(
      "ChannelLogic.findDeletionTargetsByBatchStatusAndDeletedAt",
      () =>
        this.channelRepository.findDeletionTargetsByBatchStatusAndDeletedAt(
          limit,
        ),
    );
  }

  async updateBatchStatus(id: ChannelId): Promise<boolean> {
    return this.execute("ChannelLogic.updateBatchStatus", () =>
      this.channelRepository.updateBatchStatus(id),
    );
  }
}
