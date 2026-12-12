import "reflect-metadata";
import {
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "@mtg-card-stock/core/errors";
import { Container, injectable } from "inversify";
import { describe, expect, it, vi } from "vitest";
import { CommonTypes, RepoTypes } from "../src/bootstrap/index.js";
import {
  BaseLogic,
  DrizzleTransaction,
  type ITransaction,
  resolveDb,
  runInTransactionContext,
} from "../src/database/index.js";

@injectable()
class SampleLogic extends BaseLogic {
  runExec<R>(name: string, fn: () => PromiseLike<R>) {
    return this.execute(name, fn);
  }
  runQuery<R>(name: string, fn: () => PromiseLike<R>) {
    return this.query(name, fn);
  }
}

describe("@mtg-card-stock/service-shared/database", () => {
  it("TransactionContext と DrizzleTransaction が AsyncLocalStorage 経由で tx を伝播する", async () => {
    const fallbackDb = { tag: "fallback" } as never;
    const txDb = { tag: "tx" } as never;
    expect(resolveDb(fallbackDb)).toBe(fallbackDb);

    await runInTransactionContext(txDb, async () => {
      expect(resolveDb(fallbackDb)).toBe(txDb);
    });

    const container = new Container();
    container.bind(RepoTypes.DatabaseConnector).toConstantValue({
      transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(txDb),
    });
    container.bind<ITransaction>(RepoTypes.Transaction).to(DrizzleTransaction);
    const txManager = container.get<ITransaction>(RepoTypes.Transaction);

    const resolvedInside = await txManager.startTransaction(async () =>
      resolveDb(fallbackDb),
    );
    expect(resolvedInside).toBe(txDb);
  });

  it("BaseLogic は execute / query の両方でドメイン例外を保護し、未知の例外のみ RepositoryError に変換する", async () => {
    const errorLog = vi.fn();
    const container = new Container();
    container.bind(CommonTypes.Logger).toConstantValue({ error: errorLog });
    container.bind<ITransaction>(RepoTypes.Transaction).toConstantValue({
      startTransaction: async (cb) => cb(),
    });
    container.bind(SampleLogic).toSelf();
    const logic = container.get(SampleLogic);

    await expect(
      logic.runExec("op", async () => {
        throw new ValidationError("invalid");
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      logic.runQuery("q", async () => {
        throw new NotFoundError("missing");
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(errorLog).not.toHaveBeenCalled();

    await expect(
      logic.runExec("op", async () => {
        throw new Error("deadlock");
      }),
    ).rejects.toBeInstanceOf(RepositoryError);
    expect(errorLog).toHaveBeenCalledTimes(1);
  });
});
