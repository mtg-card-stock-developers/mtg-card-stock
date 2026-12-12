import { RepoTypes as SharedRepoTypes } from "@mtg-card-stock/service-shared/bootstrap";

export {
  CommonTypes,
  ServerTypes,
} from "@mtg-card-stock/service-shared/bootstrap";

export const RepoTypes = {
  ...SharedRepoTypes,
  CommunityRepository: Symbol.for("CommunityRepository"),
  ChannelRepository: Symbol.for("ChannelRepository"),
  UserRepository: Symbol.for("UserRepository"),
  MessageRepository: Symbol.for("MessageRepository"),
  RoleRepository: Symbol.for("RoleRepository"),
} as const;

export const LogicTypes = {
  CommunityLogic: Symbol.for("CommunityLogic"),
  ChannelLogic: Symbol.for("ChannelLogic"),
  UserLogic: Symbol.for("UserLogic"),
  MessageLogic: Symbol.for("MessageLogic"),
  RoleLogic: Symbol.for("RoleLogic"),
} as const;

export const HandlerTypes = {
  IdentityHandler: Symbol.for("IdentityHandler"),
  CommunityHandler: Symbol.for("CommunityHandler"),
  ChannelHandler: Symbol.for("ChannelHandler"),
  RoleHandler: Symbol.for("RoleHandler"),
  UserHandler: Symbol.for("UserHandler"),
  MessageHandler: Symbol.for("MessageHandler"),
} as const;
