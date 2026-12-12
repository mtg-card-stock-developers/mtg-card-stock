import { SHARED_DI_TYPES } from "@mtg-card-stock/discord-shared";

export const DI_TYPES = {
  ...SHARED_DI_TYPES,
  GuildSyncService: Symbol.for("GuildSyncService"),
  RoleBindHandler: Symbol.for("RoleBindHandler"),
  RoleCreateHandler: Symbol.for("RoleCreateHandler"),
  RoleDeleteHandler: Symbol.for("RoleDeleteHandler"),
  RolePermHandler: Symbol.for("RolePermHandler"),
  RoleSysbindHandler: Symbol.for("RoleSysbindHandler"),
  FeatureToggleHandler: Symbol.for("FeatureToggleHandler"),
  WaiwaiCommandHandler: Symbol.for("WaiwaiCommandHandler"),
  ChannelCreateEventHandler: Symbol.for("ChannelCreateEventHandler"),
  ChannelDeleteEventHandler: Symbol.for("ChannelDeleteEventHandler"),
  GuildCreateEventHandler: Symbol.for("GuildCreateEventHandler"),
  GuildDeleteEventHandler: Symbol.for("GuildDeleteEventHandler"),
  GuildMemberAddEventHandler: Symbol.for("GuildMemberAddEventHandler"),
  GuildMemberRemoveEventHandler: Symbol.for("GuildMemberRemoveEventHandler"),
  MessageDeleteEventHandler: Symbol.for("MessageDeleteEventHandler"),
  ReadyEventHandler: Symbol.for("ReadyEventHandler"),
  EvtRoleCreateEventHandler: Symbol.for("EvtRoleCreateEventHandler"),
  EvtRoleDeleteEventHandler: Symbol.for("EvtRoleDeleteEventHandler"),
} as const;
