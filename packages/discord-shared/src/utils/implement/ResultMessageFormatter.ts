import { MESSAGES } from "@mtg-card-stock/contracts/messages";
import {
  AppError,
  ErrorCode,
  RepositoryError,
} from "@mtg-card-stock/core/errors";
import { injectable } from "inversify";
import type { LogicResultBackend } from "../../infrastructure/interfaces/IBackendApiClient.js";
import type {
  IFormatResultMessage,
  IResultMessageFormatter,
} from "../interfaces/IResultMessageFormatter.js";

const REASONS_MAP = MESSAGES.ja.REASONS as Record<string, string>;

function resolveLocalizedReason(rawCodeOrText: string): string | undefined {
  if (rawCodeOrText in REASONS_MAP) {
    return REASONS_MAP[rawCodeOrText];
  }
  for (const [code, localized] of Object.entries(REASONS_MAP)) {
    if (rawCodeOrText.includes(code)) {
      return localized;
    }
  }
  return undefined;
}

export function isDomainAppError(error: unknown): error is AppError {
  return (
    error instanceof AppError &&
    !(error instanceof RepositoryError) &&
    error.code !== ErrorCode.INTERNAL_ERROR &&
    error.code !== ErrorCode.API_UNAVAILABLE
  );
}

export const formatResultMessage: IFormatResultMessage = (
  result: LogicResultBackend,
  defaultSuccessMessage: string,
  defaultErrorMessagePrefix: string,
): string => {
  const prefix = result.ok ? defaultSuccessMessage : defaultErrorMessagePrefix;

  if (result.data) {
    try {
      const parsed = JSON.parse(result.data) as { reason?: unknown };
      if (parsed && typeof parsed === "object" && parsed.reason) {
        const reasonStr = String(parsed.reason);
        const localized = resolveLocalizedReason(reasonStr) ?? reasonStr;
        return prefix ? `${prefix}: ${localized}` : localized;
      }
    } catch {
      // Non-JSON data payload
    }
  }

  if (result.code) {
    const localizedFromCode = resolveLocalizedReason(result.code);
    if (localizedFromCode) {
      return prefix ? `${prefix}: ${localizedFromCode}` : localizedFromCode;
    }
  }

  return result.ok
    ? defaultSuccessMessage
    : `${defaultErrorMessagePrefix}: ${result.code}`;
};

export function formatDomainErrorMessage(
  error: AppError,
  defaultErrorMessagePrefix: string,
): string {
  const detailsReason =
    error.details &&
    typeof error.details === "object" &&
    "reason" in error.details &&
    typeof (error.details as { reason?: unknown }).reason === "string"
      ? (error.details as { reason: string }).reason
      : undefined;

  const localized =
    (detailsReason ? resolveLocalizedReason(detailsReason) : undefined) ??
    resolveLocalizedReason(error.message) ??
    error.message;

  return defaultErrorMessagePrefix
    ? `${defaultErrorMessagePrefix}: ${localized}`
    : localized;
}

@injectable()
export class ResultMessageFormatter implements IResultMessageFormatter {
  format(
    result: LogicResultBackend,
    defaultSuccessMessage: string,
    defaultErrorMessagePrefix: string,
  ): string {
    return formatResultMessage(
      result,
      defaultSuccessMessage,
      defaultErrorMessagePrefix,
    );
  }

  formatError(error: AppError, defaultErrorMessagePrefix: string): string {
    return formatDomainErrorMessage(error, defaultErrorMessagePrefix);
  }
}
