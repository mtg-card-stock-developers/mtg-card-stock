import type { MessageClientId } from "../vo/MessageClientId.js";
import type { MessageId } from "../vo/MessageId.js";

/** 削除対象メッセージを識別する DTO */
export interface DeletedMessageTargetDto {
  readonly id: MessageId;
  readonly clientId: MessageClientId;
}
