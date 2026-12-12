import {
  AppError,
  RepositoryError,
  ValidationError,
} from "@mtg-card-stock/core/errors";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { CommonTypes, RepoTypes } from "../../bootstrap/DIContainerTypes.js";
import type { ITransaction } from "../interfaces/ITransaction.js";

/**
 * DB を利用する Logic 層の共通基底クラス。
 * - `execute()`: AsyncLocalStorage 透過トランザクション内でコールバックを実行
 * - `query()`: トランザクションなしでコールバックを実行
 * - ドメイン例外 (`ValidationError`, `NotFoundError`, `AlreadyExistsError`, `PermissionDeniedError`, `ExternalServiceError`) はそのまま再スロー
 * - 永続化・予期しない例外のみエラーログを出力し `RepositoryError` としてスロー
 */
@injectable()
export abstract class BaseLogic {
  @inject(RepoTypes.Transaction)
  protected readonly transaction!: ITransaction;

  @inject(CommonTypes.Logger)
  protected readonly logger!: Logger;

  protected async execute<R>(
    operationName: string,
    fn: () => PromiseLike<R>,
  ): Promise<R> {
    try {
      return await this.transaction.startTransaction(fn);
    } catch (error) {
      if (error instanceof AppError && !(error instanceof RepositoryError)) {
        throw error;
      }
      this.logger.error({ err: error }, `${operationName} failed`);
      if (error instanceof RepositoryError) {
        throw error;
      }
      throw new RepositoryError(`${operationName} failed`, error);
    }
  }

  protected async query<R>(
    operationName: string,
    fn: () => PromiseLike<R>,
  ): Promise<R> {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof AppError && !(error instanceof RepositoryError)) {
        throw error;
      }
      this.logger.error({ err: error }, `${operationName} failed`);
      if (error instanceof RepositoryError) {
        throw error;
      }
      throw new RepositoryError(`${operationName} failed`, error);
    }
  }

  protected validateNotEmpty<T>(items: T[], fieldName: string): void {
    if (items.length === 0) {
      throw new ValidationError(`${fieldName} must not be empty`);
    }
  }

  protected validateNoDuplicates(keys: string[], fieldName: string): void {
    const unique = new Set(keys);
    if (unique.size !== keys.length) {
      throw new ValidationError(`${fieldName} contains duplicate entries`);
    }
  }
}
