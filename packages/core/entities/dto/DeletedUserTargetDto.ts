import type { UserClientId } from "../vo/UserClientId.js";
import type { UserId } from "../vo/UserId.js";

/** 削除対象ユーザーを識別する DTO */
export interface DeletedUserTargetDto {
  readonly id: UserId;
  readonly clientId: UserClientId;
}
