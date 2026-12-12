import type { CommunityClientId } from "../vo/CommunityClientId.js";
import type { CommunityId } from "../vo/CommunityId.js";

/** 削除対象コミュニティを識別する DTO */
export interface DeletedCommunityTargetDto {
  readonly id: CommunityId;
  readonly clientId: CommunityClientId;
}
