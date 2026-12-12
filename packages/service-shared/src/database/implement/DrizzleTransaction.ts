import type { MySql2Database } from "drizzle-orm/mysql2";
import { inject, injectable } from "inversify";
import { RepoTypes } from "../../bootstrap/DIContainerTypes.js";
import type { ITransaction } from "../interfaces/ITransaction.js";
import { runInTransactionContext } from "./TransactionContext.js";

/**
 * drizzle-orm の db.transaction() を使ったトランザクション管理。
 * AsyncLocalStorage を通じて、トランザクション内で実行されるリポジトリに
 * tx オブジェクトを透過的に提供する。
 */
@injectable()
export class DrizzleTransaction implements ITransaction {
  @inject(RepoTypes.DatabaseConnector)
  private readonly db!: MySql2Database;

  async startTransaction<R>(cb: () => PromiseLike<R>): Promise<R> {
    return this.db.transaction(async (tx) => {
      return runInTransactionContext(tx, cb);
    });
  }
}
