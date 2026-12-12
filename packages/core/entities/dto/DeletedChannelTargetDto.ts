import type { ChannelClientId } from "../vo/ChannelClientId.js";
import type { ChannelId } from "../vo/ChannelId.js";

/** 削除対象チャンネルを識別する DTO */
export interface DeletedChannelTargetDto {
  readonly id: ChannelId;
  readonly clientId: ChannelClientId;
}
