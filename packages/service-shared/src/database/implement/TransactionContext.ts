import { AsyncLocalStorage } from "node:async_hooks";
import type { MySqlDatabase } from "drizzle-orm/mysql-core";

const transactionStorage = new AsyncLocalStorage<
  MySqlDatabase<any, any, any, any>
>();

/**
 * アクティブなトランザクションがあればそれを、なければ fallback（素の db）を返す。
 */
export function resolveDb<T extends MySqlDatabase<any, any, any, any>>(
  fallback: T,
): T {
  return (transactionStorage.getStore() as T | undefined) ?? fallback;
}

/**
 * コールバックを指定された tx のコンテキスト内で実行する。
 */
export function runInTransactionContext<R>(
  tx: MySqlDatabase<any, any, any, any>,
  cb: () => PromiseLike<R>,
): Promise<R> {
  return transactionStorage.run(tx, cb) as Promise<R>;
}
