import type { ITransaction } from "@mtg-card-stock/service-shared/database";
import { Container } from "inversify";
import type { Logger } from "pino";
import {
  CommonTypes,
  RepoTypes,
} from "../src/infrastructure/config/DIContainerTypes.ts";
import type { ICustomRoleCommandRepository } from "../src/repository/interfaces/ICustomRoleCommandRepository.ts";
import type { ICustomRoleRepository } from "../src/repository/interfaces/ICustomRoleRepository.ts";
import type { IPredefinedRoleCommandRepository } from "../src/repository/interfaces/IPredefinedRoleCommandRepository.ts";
import type { IPredefinedRoleRepository } from "../src/repository/interfaces/IPredefinedRoleRepository.ts";
import type { IRoleCustomRoleRepository } from "../src/repository/interfaces/IRoleCustomRoleRepository.ts";
import type { IRolePredefinedRoleRepository } from "../src/repository/interfaces/IRolePredefinedRoleRepository.ts";

// ----------------------------------------------------------------
// Mock Logger
// ----------------------------------------------------------------

export function createMockLogger(): Logger & {
  lastErrorArgs: unknown[] | null;
  lastWarnArgs: unknown[] | null;
} {
  const mock = {
    lastErrorArgs: null as unknown[] | null,
    lastWarnArgs: null as unknown[] | null,
    info: () => {},
    debug: () => {},
    fatal: () => {},
    trace: () => {},
    error(...args: unknown[]) {
      mock.lastErrorArgs = args;
    },
    warn(...args: unknown[]) {
      mock.lastWarnArgs = args;
    },
  };
  return mock as unknown as Logger & {
    lastErrorArgs: unknown[] | null;
    lastWarnArgs: unknown[] | null;
  };
}

// ----------------------------------------------------------------
// Stub Factories (Proxy ベース)
// ----------------------------------------------------------------

const PASSTHROUGH_PROPS = new Set([
  "then",
  "catch",
  "finally",
  "toJSON",
  "valueOf",
  "toString",
  "constructor",
  "prototype",
  "$$typeof",
  "@@toStringTag",
  "nodeType",
]);

function stubAll<T extends object>(overrides: Partial<T> = {}): T {
  return new Proxy(overrides as T, {
    get(target, prop, receiver) {
      if (prop in target) {
        return Reflect.get(target, prop, receiver);
      }
      if (typeof prop === "symbol" || PASSTHROUGH_PROPS.has(prop as string)) {
        return undefined;
      }
      return () => {
        throw new Error(`${String(prop)} not implemented`);
      };
    },
  });
}

/** チェックなしで常にトランザクションをコールバックとして実行するスタブトランザクション */
export function createPassthroughTransaction(): ITransaction {
  return {
    startTransaction: <R>(cb: () => PromiseLike<R>) => Promise.resolve(cb()),
  };
}

export function createStubCustomRoleRepository(
  overrides: Partial<ICustomRoleRepository> = {},
): ICustomRoleRepository {
  return stubAll<ICustomRoleRepository>(overrides);
}

export function createStubCustomRoleCommandRepository(
  overrides: Partial<ICustomRoleCommandRepository> = {},
): ICustomRoleCommandRepository {
  return stubAll<ICustomRoleCommandRepository>(overrides);
}

export function createStubRoleCustomRoleRepository(
  overrides: Partial<IRoleCustomRoleRepository> = {},
): IRoleCustomRoleRepository {
  return stubAll<IRoleCustomRoleRepository>(overrides);
}

export function createStubPredefinedRoleRepository(
  overrides: Partial<IPredefinedRoleRepository> = {},
): IPredefinedRoleRepository {
  return stubAll<IPredefinedRoleRepository>(overrides);
}

export function createStubPredefinedRoleCommandRepository(
  overrides: Partial<IPredefinedRoleCommandRepository> = {},
): IPredefinedRoleCommandRepository {
  return stubAll<IPredefinedRoleCommandRepository>(overrides);
}

export function createStubRolePredefinedRoleRepository(
  overrides: Partial<IRolePredefinedRoleRepository> = {},
): IRolePredefinedRoleRepository {
  return stubAll<IRolePredefinedRoleRepository>(overrides);
}

// ----------------------------------------------------------------
// テスト用 DI コンテナ
// ----------------------------------------------------------------

/**
 * テスト用の最小 DI コンテナを作成する。
 * Logger とパススルー Transaction をバインド済み。
 */
export function createTestContainer(): Container {
  const c = new Container();
  c.bind(CommonTypes.Logger).toConstantValue(createMockLogger());
  c.bind(RepoTypes.Transaction).toConstantValue(createPassthroughTransaction());
  return c;
}
