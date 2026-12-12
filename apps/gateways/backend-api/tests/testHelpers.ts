import { Container } from "inversify";
import type { Logger } from "pino";
import type { IAuthServiceClient } from "../src/client/interfaces/IAuthServiceClient.ts";
import type { IFeatureServiceClient } from "../src/client/interfaces/IFeatureServiceClient.ts";
import type { IIdentityServiceClient } from "../src/client/interfaces/IIdentityServiceClient.ts";
import type { IUtilityServiceClient } from "../src/client/interfaces/IUtilityServiceClient.ts";
import { CommonTypes } from "../src/infrastructure/config/DIContainerTypes.ts";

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
// Stub Factories (Proxy ベース)
// ----------------------------------------------------------------

/**
 * Proxy ベースのスタブを生成する。
 * アクセスされたプロパティは自動的に "not implemented" を throw する関数を返す。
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

export function createStubUtilityServiceClient(
  overrides: Partial<IUtilityServiceClient> = {},
): IUtilityServiceClient {
  return stubAll<IUtilityServiceClient>(overrides);
}

export function createStubFeatureServiceClient(
  overrides: Partial<IFeatureServiceClient> = {},
): IFeatureServiceClient {
  return stubAll<IFeatureServiceClient>(overrides);
}

export function createStubIdentityServiceClient(
  overrides: Partial<IIdentityServiceClient> = {},
): IIdentityServiceClient {
  return stubAll<IIdentityServiceClient>(overrides);
}

export function createStubAuthServiceClient(
  overrides: Partial<IAuthServiceClient> = {},
): IAuthServiceClient {
  return stubAll<IAuthServiceClient>(overrides);
}

// ----------------------------------------------------------------
// テスト用 DI コンテナ
// ----------------------------------------------------------------

/**
 * テスト用の最小 DI コンテナを作成する。
 * Logger をバインド済み。
 */
export function createTestContainer(): Container {
  const c = new Container();
  c.bind(CommonTypes.Logger).toConstantValue(createMockLogger());
  return c;
}
