import type {
  DeletedMessageTargetDto,
  MessageDto,
} from "@mtg-card-stock/core/entities/dto";
import type {
  MessageChannelId,
  MessageClientId,
  MessageCommunityId,
  MessageId,
  MessageUserId,
} from "@mtg-card-stock/core/entities/vo";
import { BaseLogic } from "@mtg-card-stock/service-shared/database";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../infrastructure/config/DIContainerTypes.ts";
import type { IMessageRepository } from "../../repository/interfaces/IMessageRepository.ts";
import type { IMessageLogic } from "../interfaces/IMessageLogic.ts";

@injectable()
export class MessageLogic extends BaseLogic implements IMessageLogic {
  @inject(RepoTypes.MessageRepository)
  private readonly messageRepository!: IMessageRepository;

  async bulkCreate(data: MessageDto[]): Promise<void> {
    this.validateNotEmpty(data, "messages");
    this.validateNoDuplicates(
      data.map(
        (d) =>
          `${d.clientType.getValue()}:${d.clientId.getValue()}:${d.communityId.getValue()}`,
      ),
      "messages",
    );
    await this.execute("MessageLogic.bulkCreate", async () => {
      const existingIds = await Promise.all(
        data.map((d) => this.messageRepository.getId(d)),
      );
      const newData = data.filter((_, index) => !existingIds[index]);

      if (newData.length > 0) {
        await this.messageRepository.bulkCreate(newData);
      }
    });
  }

  async findOrCreate(data: MessageDto): Promise<MessageId> {
    return this.execute("MessageLogic.findOrCreate", () =>
      this.messageRepository.findOrCreate(data),
    );
  }

  async deleteByCommunityId(communityId: MessageCommunityId): Promise<boolean> {
    return this.execute("MessageLogic.deleteByCommunityId", () =>
      this.messageRepository.deleteByCommunityId(communityId),
    );
  }

  async deleteByCommunityIdAndClientId(
    communityId: MessageCommunityId,
    clientId: MessageClientId,
  ): Promise<boolean> {
    return this.execute("MessageLogic.deleteByCommunityIdAndClientId", () =>
      this.messageRepository.deleteByCommunityIdAndClientId(
        communityId,
        clientId,
      ),
    );
  }

  async deleteNotBelongByCommunityIdAndClientIds(
    communityId: MessageCommunityId,
    clientIds: MessageClientId[],
  ): Promise<boolean> {
    this.validateNotEmpty(clientIds, "clientIds");
    return this.execute(
      "MessageLogic.deleteNotBelongByCommunityIdAndClientIds",
      () =>
        this.messageRepository.deleteNotBelongByCommunityIdAndClientIds(
          communityId,
          clientIds,
        ),
    );
  }

  async getId(data: MessageDto): Promise<MessageId | undefined> {
    return this.query("MessageLogic.getId", () =>
      this.messageRepository.getId(data),
    );
  }

  async getIdByCommunityIdAndClientId(
    communityId: MessageCommunityId,
    clientId: MessageClientId,
  ): Promise<MessageId | undefined> {
    return this.query("MessageLogic.getIdByCommunityIdAndClientId", () =>
      this.messageRepository.getIdByCommunityIdAndClientId(
        communityId,
        clientId,
      ),
    );
  }

  async getClientIdById(id: MessageId): Promise<MessageClientId | undefined> {
    return this.query("MessageLogic.getClientIdById", () =>
      this.messageRepository.getClientIdById(id),
    );
  }

  async deleteByUserIdAndReturnClientIds(
    userId: MessageUserId,
  ): Promise<MessageClientId[]> {
    return this.execute("MessageLogic.deleteByUserIdAndReturnClientIds", () =>
      this.messageRepository.deleteByUserIdAndReturnClientIds(userId),
    );
  }

  async deleteByChannelIdAndReturnClientIds(
    channelId: MessageChannelId,
  ): Promise<MessageClientId[]> {
    return this.execute(
      "MessageLogic.deleteByChannelIdAndReturnClientIds",
      () =>
        this.messageRepository.deleteByChannelIdAndReturnClientIds(channelId),
    );
  }

  async findByBatchStatusAndDeletedAt(limit: number): Promise<MessageId[]> {
    return this.query("MessageLogic.findByBatchStatusAndDeletedAt", () =>
      this.messageRepository.findByBatchStatusAndDeletedAt(limit),
    );
  }

  async findDeletionTargetsByBatchStatusAndDeletedAt(
    limit: number,
  ): Promise<DeletedMessageTargetDto[]> {
    return this.query(
      "MessageLogic.findDeletionTargetsByBatchStatusAndDeletedAt",
      () =>
        this.messageRepository.findDeletionTargetsByBatchStatusAndDeletedAt(
          limit,
        ),
    );
  }

  async updateBatchStatus(id: MessageId): Promise<boolean> {
    return this.execute("MessageLogic.updateBatchStatus", () =>
      this.messageRepository.updateBatchStatus(id),
    );
  }
}
