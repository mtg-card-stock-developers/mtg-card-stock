import type { MessageChannelId } from "../vo/MessageChannelId.js";
import type { MessageClientId } from "../vo/MessageClientId.js";
import type { MessageClientType } from "../vo/MessageClientType.js";
import type { MessageCommunityId } from "../vo/MessageCommunityId.js";
import type { MessageUserId } from "../vo/MessageUserId.js";

/** メッセージ情報を転送する DTO */
export interface MessageDto {
  readonly clientType: MessageClientType;
  readonly clientId: MessageClientId;
  readonly communityId: MessageCommunityId;
  readonly userId: MessageUserId;
  readonly channelId: MessageChannelId;
}
