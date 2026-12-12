import "reflect-metadata";
import type {
  DiscordBotClientOptions,
  DiscordConfig,
  GrpcConfig,
} from "@mtg-card-stock/discord-shared/config";
import {
  BackendApiClient,
  type IBackendApiClient,
} from "@mtg-card-stock/discord-shared/infrastructure";
import {
  CommandPresenter,
  type ICommandPresenter,
} from "@mtg-card-stock/discord-shared/presenter";
import {
  BotClient,
  CommandRegister,
  type IBotClient,
  type ICommandRegister,
  type IEventHandler,
  type ISlashCommandHandler,
  type ISlashCommandRouter,
  SlashCommandRouter,
} from "@mtg-card-stock/discord-shared/router";
import {
  CommandPermissionGuard,
  type ICommandPermissionGuard,
  type IResultMessageFormatter,
  ResultMessageFormatter,
} from "@mtg-card-stock/discord-shared/utils";
import { GatewayIntentBits, Partials } from "discord.js";
import { Container } from "inversify";
import pino from "pino";

import { DI_TYPES } from "./DITypes.ts";
import { FeatureToggleHandler } from "./handler/implement/commands/FeatureToggleHandler.ts";
import { RoleBindHandler } from "./handler/implement/commands/RoleBindHandler.ts";
import { RoleCreateHandler as CmdRoleCreateHandler } from "./handler/implement/commands/RoleCreateHandler.ts";
import { RoleDeleteHandler as CmdRoleDeleteHandler } from "./handler/implement/commands/RoleDeleteHandler.ts";
import { RolePermHandler } from "./handler/implement/commands/RolePermHandler.ts";
import { RoleSysbindHandler } from "./handler/implement/commands/RoleSysbindHandler.ts";
import { WaiwaiCommandHandler } from "./handler/implement/commands/WaiwaiCommandHandler.ts";
import { ChannelCreateEventHandler } from "./handler/implement/events/ChannelCreateEventHandler.ts";
import { ChannelDeleteEventHandler } from "./handler/implement/events/ChannelDeleteEventHandler.ts";
import { GuildCreateEventHandler } from "./handler/implement/events/GuildCreateEventHandler.ts";
import { GuildDeleteEventHandler } from "./handler/implement/events/GuildDeleteEventHandler.ts";
import { GuildMemberAddEventHandler } from "./handler/implement/events/GuildMemberAddEventHandler.ts";
import { GuildMemberRemoveEventHandler } from "./handler/implement/events/GuildMemberRemoveEventHandler.ts";
import { MessageDeleteEventHandler } from "./handler/implement/events/MessageDeleteEventHandler.ts";
import { ReadyEventHandler } from "./handler/implement/events/ReadyEventHandler.ts";
import { RoleCreateEventHandler as EvtRoleCreateEventHandler } from "./handler/implement/events/RoleCreateEventHandler.ts";
import { RoleDeleteEventHandler as EvtRoleDeleteEventHandler } from "./handler/implement/events/RoleDeleteEventHandler.ts";
import type { IFeatureToggleHandler } from "./handler/interfaces/commands/IFeatureToggleHandler.ts";
import type { IRoleBindHandler } from "./handler/interfaces/commands/IRoleBindHandler.ts";
import type { IRoleCreateHandler } from "./handler/interfaces/commands/IRoleCreateHandler.ts";
import type { IRoleDeleteHandler } from "./handler/interfaces/commands/IRoleDeleteHandler.ts";
import type { IRolePermHandler } from "./handler/interfaces/commands/IRolePermHandler.ts";
import type { IRoleSysbindHandler } from "./handler/interfaces/commands/IRoleSysbindHandler.ts";
import type { IWaiwaiCommandHandler } from "./handler/interfaces/commands/IWaiwaiCommandHandler.ts";
import type { IChannelCreateEventHandler } from "./handler/interfaces/events/IChannelCreateEventHandler.ts";
import type { IChannelDeleteEventHandler } from "./handler/interfaces/events/IChannelDeleteEventHandler.ts";
import type { IGuildCreateEventHandler } from "./handler/interfaces/events/IGuildCreateEventHandler.ts";
import type { IGuildDeleteEventHandler } from "./handler/interfaces/events/IGuildDeleteEventHandler.ts";
import type { IGuildMemberAddEventHandler } from "./handler/interfaces/events/IGuildMemberAddEventHandler.ts";
import type { IGuildMemberRemoveEventHandler } from "./handler/interfaces/events/IGuildMemberRemoveEventHandler.ts";
import type { IMessageDeleteEventHandler } from "./handler/interfaces/events/IMessageDeleteEventHandler.ts";
import type { IReadyEventHandler } from "./handler/interfaces/events/IReadyEventHandler.ts";
import type { IRoleCreateEventHandler } from "./handler/interfaces/events/IRoleCreateEventHandler.ts";
import type { IRoleDeleteEventHandler } from "./handler/interfaces/events/IRoleDeleteEventHandler.ts";
import { loadLocalConfig } from "./infrastructure/config/Loaders.ts";
import { GuildSyncService } from "./service/implement/GuildSyncService.ts";
import type { IGuildSyncService } from "./service/interfaces/IGuildSyncService.ts";

function bindSharedUtilities(c: Container): void {
  c.bind<IBackendApiClient>(DI_TYPES.BackendApiClient)
    .to(BackendApiClient)
    .inSingletonScope();
  c.bind<ICommandPresenter>(DI_TYPES.CommandPresenter)
    .to(CommandPresenter)
    .inSingletonScope();
  c.bind<ICommandPermissionGuard>(DI_TYPES.CommandPermissionGuard)
    .to(CommandPermissionGuard)
    .inSingletonScope();
  c.bind<IResultMessageFormatter>(DI_TYPES.ResultMessageFormatter)
    .to(ResultMessageFormatter)
    .inSingletonScope();
}

function bindServices(c: Container): void {
  c.bind<IGuildSyncService>(DI_TYPES.GuildSyncService)
    .to(GuildSyncService)
    .inSingletonScope();
}

function bindRouters(c: Container): void {
  c.bind<DiscordBotClientOptions>(DI_TYPES.BotClientOptions).toConstantValue({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildMembers,
    ],
    partials: [Partials.Message, Partials.Channel],
  });
  c.bind<ISlashCommandRouter>(DI_TYPES.SlashCommandRouter)
    .to(SlashCommandRouter)
    .inSingletonScope();
  c.bind<ICommandRegister>(DI_TYPES.CommandRegister)
    .to(CommandRegister)
    .inSingletonScope();
  c.bind<() => ICommandRegister>(
    DI_TYPES.CommandRegisterFactory,
  ).toConstantValue(() => c.get<ICommandRegister>(DI_TYPES.CommandRegister));
  c.bind<IBotClient>(DI_TYPES.BotClient).to(BotClient).inSingletonScope();
}

function bindSlashCommandHandlers(c: Container): void {
  const commandBindings: Array<
    [symbol, new (...args: never[]) => ISlashCommandHandler]
  > = [
    [DI_TYPES.WaiwaiCommandHandler, WaiwaiCommandHandler],
    [DI_TYPES.RoleCreateHandler, CmdRoleCreateHandler],
    [DI_TYPES.RoleDeleteHandler, CmdRoleDeleteHandler],
    [DI_TYPES.RolePermHandler, RolePermHandler],
    [DI_TYPES.RoleBindHandler, RoleBindHandler],
    [DI_TYPES.RoleSysbindHandler, RoleSysbindHandler],
    [DI_TYPES.FeatureToggleHandler, FeatureToggleHandler],
  ];

  c.bind<IWaiwaiCommandHandler>(DI_TYPES.WaiwaiCommandHandler)
    .to(WaiwaiCommandHandler)
    .inSingletonScope();
  c.bind<IRoleCreateHandler>(DI_TYPES.RoleCreateHandler)
    .to(CmdRoleCreateHandler)
    .inSingletonScope();
  c.bind<IRoleDeleteHandler>(DI_TYPES.RoleDeleteHandler)
    .to(CmdRoleDeleteHandler)
    .inSingletonScope();
  c.bind<IRolePermHandler>(DI_TYPES.RolePermHandler)
    .to(RolePermHandler)
    .inSingletonScope();
  c.bind<IRoleBindHandler>(DI_TYPES.RoleBindHandler)
    .to(RoleBindHandler)
    .inSingletonScope();
  c.bind<IRoleSysbindHandler>(DI_TYPES.RoleSysbindHandler)
    .to(RoleSysbindHandler)
    .inSingletonScope();
  c.bind<IFeatureToggleHandler>(DI_TYPES.FeatureToggleHandler)
    .to(FeatureToggleHandler)
    .inSingletonScope();

  for (const [sym] of commandBindings) {
    c.bind<ISlashCommandHandler>(DI_TYPES.SlashCommandHandler).toService(sym);
  }
}

function bindEventHandlers(c: Container): void {
  const eventSymbols: symbol[] = [
    DI_TYPES.ChannelCreateEventHandler,
    DI_TYPES.ChannelDeleteEventHandler,
    DI_TYPES.GuildCreateEventHandler,
    DI_TYPES.GuildDeleteEventHandler,
    DI_TYPES.GuildMemberAddEventHandler,
    DI_TYPES.GuildMemberRemoveEventHandler,
    DI_TYPES.MessageDeleteEventHandler,
    DI_TYPES.ReadyEventHandler,
    DI_TYPES.EvtRoleCreateEventHandler,
    DI_TYPES.EvtRoleDeleteEventHandler,
  ];

  c.bind<IChannelCreateEventHandler>(DI_TYPES.ChannelCreateEventHandler)
    .to(ChannelCreateEventHandler)
    .inSingletonScope();
  c.bind<IChannelDeleteEventHandler>(DI_TYPES.ChannelDeleteEventHandler)
    .to(ChannelDeleteEventHandler)
    .inSingletonScope();
  c.bind<IGuildCreateEventHandler>(DI_TYPES.GuildCreateEventHandler)
    .to(GuildCreateEventHandler)
    .inSingletonScope();
  c.bind<IGuildDeleteEventHandler>(DI_TYPES.GuildDeleteEventHandler)
    .to(GuildDeleteEventHandler)
    .inSingletonScope();
  c.bind<IGuildMemberAddEventHandler>(DI_TYPES.GuildMemberAddEventHandler)
    .to(GuildMemberAddEventHandler)
    .inSingletonScope();
  c.bind<IGuildMemberRemoveEventHandler>(DI_TYPES.GuildMemberRemoveEventHandler)
    .to(GuildMemberRemoveEventHandler)
    .inSingletonScope();
  c.bind<IMessageDeleteEventHandler>(DI_TYPES.MessageDeleteEventHandler)
    .to(MessageDeleteEventHandler)
    .inSingletonScope();
  c.bind<IReadyEventHandler>(DI_TYPES.ReadyEventHandler)
    .to(ReadyEventHandler)
    .inSingletonScope();
  c.bind<IRoleCreateEventHandler>(DI_TYPES.EvtRoleCreateEventHandler)
    .to(EvtRoleCreateEventHandler)
    .inSingletonScope();
  c.bind<IRoleDeleteEventHandler>(DI_TYPES.EvtRoleDeleteEventHandler)
    .to(EvtRoleDeleteEventHandler)
    .inSingletonScope();

  for (const sym of eventSymbols) {
    c.bind<IEventHandler>(DI_TYPES.EventHandler).toService(sym);
  }
}

export async function createContainer(): Promise<Container> {
  const c = new Container();

  const resolvedConfig = await loadLocalConfig();

  c.bind(DI_TYPES.Logger).toConstantValue(
    pino({ level: resolvedConfig.logLevel }),
  );
  c.bind<GrpcConfig>(DI_TYPES.GrpcConfig).toConstantValue(resolvedConfig.grpc);
  c.bind<DiscordConfig>(DI_TYPES.DiscordConfig).toConstantValue(
    resolvedConfig.discord,
  );

  bindSharedUtilities(c);
  bindServices(c);
  bindSlashCommandHandlers(c);
  bindEventHandlers(c);
  bindRouters(c);

  return c;
}
