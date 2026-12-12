/**
 * @mtg-card-stock/core 共通エラー階層。
 * 全レイヤー・マイクロサービスで統一されたドメイン例外と永続化例外を定義する。
 *
 * gRPC ステータスとの標準マッピング:
 *   RepositoryError      → INTERNAL          (E0001: DB/永続化障害)
 *   ValidationError      → INVALID_ARGUMENT  (E0002: 入力検証失敗)
 *   NotFoundError        → NOT_FOUND         (E0003: 対象リソース不在)
 *   AlreadyExistsError   → ALREADY_EXISTS    (E0004: 一意制約・重複)
 *   PermissionDeniedError→ PERMISSION_DENIED (E0005: 権限不足)
 *   ExternalServiceError → UNAVAILABLE       (E0101: 外部API疎通障害)
 */

export * from "./AppError.js";
export * from "./ErrorCode.js";
export * from "./LogicErrorReason.js";
export * from "./LogicResult.js";

import { AppError } from "./AppError.js";
import { ErrorCode } from "./ErrorCode.js";

/**
 * データベース・永続化層の障害を表すインフラ例外。
 * ドメイン例外とは分離し、gRPC INTERNAL へマッピングされる。
 */
export class RepositoryError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(ErrorCode.INTERNAL_ERROR, message, cause);
    this.name = "RepositoryError";
  }
}

/**
 * 入力バリデーションで発生したドメイン例外。
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(ErrorCode.VALIDATION_ERROR, message, details);
    this.name = "ValidationError";
  }
}

/**
 * リソースが見つからない場合のドメイン例外。
 */
export class NotFoundError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(ErrorCode.NOT_FOUND, message, cause);
    this.name = "NotFoundError";
  }
}

/**
 * リソースが既に存在する場合のドメイン例外。
 */
export class AlreadyExistsError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(ErrorCode.ALREADY_EXISTS, message, cause);
    this.name = "AlreadyExistsError";
  }
}

/**
 * 権限不足で操作が拒否された場合のドメイン例外。
 */
export class PermissionDeniedError extends AppError {
  constructor(message: string, details?: unknown) {
    super(ErrorCode.PERMISSION_DENIED, message, details);
    this.name = "PermissionDeniedError";
  }
}

/**
 * 外部サービスの呼び出し障害を表す例外。
 */
export class ExternalServiceError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(ErrorCode.API_UNAVAILABLE, message, cause);
    this.name = "ExternalServiceError";
  }
}
