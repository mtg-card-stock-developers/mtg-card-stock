import type { ChannelClientId } from "../vo/ChannelClientId.js";
import type { ChannelClientType } from "../vo/ChannelClientType.js";
import type { ChannelCommunityId } from "../vo/ChannelCommunityId.js";
import type { ChannelType } from "../vo/ChannelType.js";

/** チャンネル情報を転送する DTO */
export interface ChannelDto {
  readonly clientType: ChannelClientType;
  readonly clientId: ChannelClientId;
  readonly channelType: ChannelType;
  readonly communityId: ChannelCommunityId;
}
