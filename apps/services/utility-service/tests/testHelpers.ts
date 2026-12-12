import { Container } from "inversify";
import type { Logger } from "pino";
import { CommonTypes } from "../src/infrastructure/config/DIContainerTypes.ts";
import type { IWaiwaiLogic } from "../src/logic/interfaces/IWaiwaiLogic.ts";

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

export function createStubWaiwaiLogic(
  overrides: Partial<IWaiwaiLogic> = {},
): IWaiwaiLogic {
  return stubAll<IWaiwaiLogic>(overrides);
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
