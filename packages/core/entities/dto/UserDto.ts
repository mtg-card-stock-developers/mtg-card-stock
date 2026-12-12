import type { UserClientId } from "../vo/UserClientId.js";
import type { UserClientType } from "../vo/UserClientType.js";
import type { UserCommunityId } from "../vo/UserCommunityId.js";
import type { UserType } from "../vo/UserType.js";

/** ユーザー情報を転送する DTO */
export interface UserDto {
  readonly clientType: UserClientType;
  readonly clientId: UserClientId;
  readonly userType: UserType;
  readonly communityId: UserCommunityId;
}
