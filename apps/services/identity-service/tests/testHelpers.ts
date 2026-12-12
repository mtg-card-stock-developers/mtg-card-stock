import type { ITransaction } from "@mtg-card-stock/service-shared/database";
import { Container } from "inversify";
import type { Logger } from "pino";
import {
  CommonTypes,
  RepoTypes,
} from "../src/infrastructure/config/DIContainerTypes.ts";
import type { IChannelLogic } from "../src/logic/interfaces/IChannelLogic.ts";
import type { ICommunityLogic } from "../src/logic/interfaces/ICommunityLogic.ts";
import type { IMessageLogic } from "../src/logic/interfaces/IMessageLogic.ts";
import type { IRoleLogic } from "../src/logic/interfaces/IRoleLogic.ts";
import type { IUserLogic } from "../src/logic/interfaces/IUserLogic.ts";
import type { IChannelRepository } from "../src/repository/interfaces/IChannelRepository.ts";
import type { ICommunityRepository } from "../src/repository/interfaces/ICommunityRepository.ts";
import type { IMessageRepository } from "../src/repository/interfaces/IMessageRepository.ts";
import type { IRoleRepository } from "../src/repository/interfaces/IRoleRepository.ts";
import type { IUserRepository } from "../src/repository/interfaces/IUserRepository.ts";

// ----------------------------------------------------------------
// Mock Logger
// ----------------------------------------------------------------

export function createMockLogger(): Logger & {
  lastErrorArgs: unknown[] | null;
} {
  const mock = {
    lastErrorArgs: null as unknown[] | null,
    info: () => {},
    warn: () => {},
    debug: () => {},
    fatal: () => {},
    trace: () => {},
    error(...args: unknown[]) {
      mock.lastErrorArgs = args;
    },
  };
  return mock as unknown as Logger & { lastErrorArgs: unknown[] | null };
}

// ----------------------------------------------------------------
// Mock Transaction
// ----------------------------------------------------------------

export function createMockTransaction(): ITransaction {
  return {
    async startTransaction<R>(cb: () => PromiseLike<R>): Promise<R> {
      return await cb();
    },
  };
}

// ----------------------------------------------------------------
// Stub Repository Factories
// ----------------------------------------------------------------

/**
 * Proxy ベースのスタブを生成する。
 * アクセスされたプロパティは自動的に "not implemented" を throw する関数を返す。
 * ハードコードされたメソッド名リストが不要になり、インターフェース変更時の同期漏れを防ぐ。
 */
const PASSTHROUGH_PROPS = new Set([
  "then",
  "catch",
  "finally", // Promise/thenable チェック (Inversify)
  "toJSON",
  "valueOf",
  "toString", // シリアライズ/変換
  "constructor",
  "prototype", // クラス関連
  "$$typeof",
  "@@toStringTag", // React/Symbol
  "nodeType", // DOM チェック
]);

function stubAll<T extends object>(overrides: Partial<T> = {}): T {
  return new Proxy(overrides as T, {
    get(target, prop, receiver) {
      if (prop in target) {
        return Reflect.get(target, prop, receiver);
      }
      // Symbol や特殊プロパティはスルー
      if (typeof prop === "symbol" || PASSTHROUGH_PROPS.has(prop)) {
        return undefined;
      }
      return () => {
        throw new Error(`${String(prop)} not implemented`);
      };
    },
  });
}

export function createStubCommunityRepository(
  overrides: Partial<ICommunityRepository> = {},
): ICommunityRepository {
  return stubAll<ICommunityRepository>(overrides);
}

export function createStubChannelRepository(
  overrides: Partial<IChannelRepository> = {},
): IChannelRepository {
  return stubAll<IChannelRepository>(overrides);
}

export function createStubRoleRepository(
  overrides: Partial<IRoleRepository> = {},
): IRoleRepository {
  return stubAll<IRoleRepository>(overrides);
}

export function createStubUserRepository(
  overrides: Partial<IUserRepository> = {},
): IUserRepository {
  return stubAll<IUserRepository>(overrides);
}

export function createStubMessageRepository(
  overrides: Partial<IMessageRepository> = {},
): IMessageRepository {
  return stubAll<IMessageRepository>(overrides);
}

// ----------------------------------------------------------------
// Stub Logic Factories
// ----------------------------------------------------------------

export function createStubCommunityLogic(
  overrides: Partial<ICommunityLogic> = {},
): ICommunityLogic {
  return stubAll<ICommunityLogic>(overrides);
}

export function createStubChannelLogic(
  overrides: Partial<IChannelLogic> = {},
): IChannelLogic {
  return stubAll<IChannelLogic>(overrides);
}

export function createStubRoleLogic(
  overrides: Partial<IRoleLogic> = {},
): IRoleLogic {
  return stubAll<IRoleLogic>(overrides);
}

export function createStubUserLogic(
  overrides: Partial<IUserLogic> = {},
): IUserLogic {
  return stubAll<IUserLogic>(overrides);
}

export function createStubMessageLogic(
  overrides: Partial<IMessageLogic> = {},
): IMessageLogic {
  return stubAll<IMessageLogic>(overrides);
}

// ----------------------------------------------------------------
// テスト用 DI コンテナ
// ----------------------------------------------------------------

/**
 * テスト用の最小 DI コンテナを作成する。
 * Logger と Transaction をバインド済み。
 */
export function createTestContainer(): Container {
  const c = new Container();
  c.bind(CommonTypes.Logger).toConstantValue(createMockLogger());
  c.bind(RepoTypes.Transaction).toConstantValue(createMockTransaction());
  return c;
}
