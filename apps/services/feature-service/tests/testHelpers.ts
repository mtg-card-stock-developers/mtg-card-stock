import type { ITransaction } from "@mtg-card-stock/service-shared/database";
import { Container } from "inversify";
import type { Logger } from "pino";
import {
  CommonTypes,
  RepoTypes,
} from "../src/infrastructure/config/DIContainerTypes.ts";
import type { IBotFeatureRepository } from "../src/repository/interfaces/IBotFeatureRepository.ts";
import type { IFeatureToggleRepository } from "../src/repository/interfaces/IFeatureToggleRepository.ts";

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

export function createStubBotFeatureRepository(
  overrides: Partial<IBotFeatureRepository> = {},
): IBotFeatureRepository {
  return stubAll<IBotFeatureRepository>(overrides);
}

export function createStubFeatureToggleRepository(
  overrides: Partial<IFeatureToggleRepository> = {},
): IFeatureToggleRepository {
  return stubAll<IFeatureToggleRepository>(overrides);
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
