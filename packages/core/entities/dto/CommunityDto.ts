import type { CommunityClientId } from "../vo/CommunityClientId.js";
import type { CommunityClientType } from "../vo/CommunityClientType.js";

/** コミュニティ情報を転送する DTO */
export interface CommunityDto {
  readonly clientType: CommunityClientType;
  readonly clientId: CommunityClientId;
}
