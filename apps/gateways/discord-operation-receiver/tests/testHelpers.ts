import type { CommandReplyDto } from "@mtg-card-stock/core/entities/dto";
import type { IBackendApiClient } from "@mtg-card-stock/discord-shared/infrastructure";
import type { ICommandPresenter } from "@mtg-card-stock/discord-shared/presenter";
import type { ISlashCommandHandler } from "@mtg-card-stock/discord-shared/router";
import {
  CommandPermissionGuard,
  type ICommandPermissionGuard,
  type IResultMessageFormatter,
  ResultMessageFormatter,
} from "@mtg-card-stock/discord-shared/utils";
import { SlashCommandBuilder } from "discord.js";
import { Container } from "inversify";
import type { Logger } from "pino";
import { DI_TYPES } from "../src/DITypes.ts";

export function createMockLogger(): Logger {
  return {
    info: () => {},
    error: () => {},
    warn: () => {},
    debug: () => {},
    fatal: () => {},
    trace: () => {},
  } as unknown as Logger;
}

export function createMockPresenter(): ICommandPresenter & {
  lastReply: CommandReplyDto | null;
  lastError: CommandReplyDto | null;
  replyErrorShouldThrow: Error | null;
} {
  return {
    lastReply: null,
    lastError: null,
    replyErrorShouldThrow: null,
    async reply(_interaction, data) {
      this.lastReply = data;
    },
    async replyError(_interaction, data) {
      if (this.replyErrorShouldThrow) throw this.replyErrorShouldThrow;
      this.lastError = data;
    },
  };
}

export function createMockBackendApiClient(
  result: string | Error,
): IBackendApiClient {
  return {
    async waiwai() {
      if (result instanceof Error) throw result;
      return { message: result };
    },
    async communityGetId() {
      return 1;
    },
    async getEnabledFeatures() {
      return ["utility", "role"];
    },
    async checkCustomRolePermission() {
      return true;
    },
    async checkPredefinedRolePermission() {
      return true;
    },
    async getRoleIdByCommunityIdAndClientId() {
      return 1;
    },
  } as unknown as IBackendApiClient;
}

export interface MockInteraction {
  deferred: boolean;
  replied: boolean;
  commandName: string;
  lastReply: unknown;
  lastEditReply: unknown;
  guildId?: string;
  user?: { id: string };
  member?: { roles: unknown[] };
  deferReply(options?: unknown): Promise<void>;
  reply(options: unknown): Promise<void>;
  editReply(message: unknown): Promise<unknown>;
  isChatInputCommand(): boolean;
  isModalSubmit(): boolean;
  readonly wasDeferCalled: boolean;
}

export function createMockInteraction(
  options: {
    commandName?: string;
    deferred?: boolean;
    replied?: boolean;
    isChatInputCommand?: boolean;
    deferReplyShouldThrow?: Error;
  } = {},
): MockInteraction {
  let deferCalled = false;
  return {
    deferred: options.deferred ?? false,
    replied: options.replied ?? false,
    commandName: options.commandName ?? "test-cmd",
    lastReply: null,
    lastEditReply: null,
    guildId: "mock-guild-id",
    user: { id: "1234567890" },
    member: { roles: [] },
    async deferReply(_opts?: unknown) {
      if (options.deferReplyShouldThrow) throw options.deferReplyShouldThrow;
      deferCalled = true;
      this.deferred = true;
    },
    async reply(opts: unknown) {
      this.lastReply = opts;
      this.replied = true;
    },
    async editReply(message: unknown) {
      this.lastEditReply = message;
      return message;
    },
    isChatInputCommand() {
      return options.isChatInputCommand ?? true;
    },
    isModalSubmit() {
      return false;
    },
    get wasDeferCalled() {
      return deferCalled;
    },
  } as MockInteraction;
}

export function createMockHandler(
  commandName: string,
  handleFn: (interaction: unknown) => Promise<void> = async () => {},
  featureName = "utility",
): ISlashCommandHandler {
  return {
    featureName,
    commandDefinition: new SlashCommandBuilder()
      .setName(commandName)
      .setDescription(`Test ${commandName}`),
    handle: handleFn as ISlashCommandHandler["handle"],
  };
}

export function createMockClient() {
  const listeners: Map<string, ((...args: unknown[]) => void)[]> = new Map();
  return {
    on(event: string, cb: (...args: unknown[]) => void) {
      const existing = listeners.get(event) ?? [];
      existing.push(cb);
      listeners.set(event, existing);
      return this;
    },
    async emit(event: string, ...args: unknown[]) {
      const cbs = listeners.get(event) ?? [];
      for (const cb of cbs) {
        await cb(...args);
      }
    },
  };
}

export function createTestContainer(): Container {
  const c = new Container();
  c.bind(DI_TYPES.Logger).toConstantValue(createMockLogger());
  c.bind<ICommandPermissionGuard>(DI_TYPES.CommandPermissionGuard).to(
    CommandPermissionGuard,
  );
  c.bind<IResultMessageFormatter>(DI_TYPES.ResultMessageFormatter).to(
    ResultMessageFormatter,
  );
  return c;
}
