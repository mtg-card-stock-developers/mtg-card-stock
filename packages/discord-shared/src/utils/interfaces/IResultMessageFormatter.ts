import type { AppError } from "@mtg-card-stock/core/errors";
import type { LogicResultBackend } from "../../infrastructure/interfaces/IBackendApiClient.js";

export type IFormatResultMessage = (
  result: LogicResultBackend,
  defaultSuccessMessage: string,
  defaultErrorMessagePrefix: string,
) => string;

export interface IResultMessageFormatter {
  format(
    result: LogicResultBackend,
    defaultSuccessMessage: string,
    defaultErrorMessagePrefix: string,
  ): string;

  formatError(error: AppError, defaultErrorMessagePrefix: string): string;
}
