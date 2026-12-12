import type { Logger } from "pino";
import type { IBackendApiClient } from "../../infrastructure/interfaces/IBackendApiClient.js";
import type { CommandOrModalInteraction } from "../../presenter/interfaces/ICommandPresenter.js";

export type PermissionDenyReason =
  | "FEATURE_DISABLED"
  | "NO_PERMISSION"
  | "BACKEND_ERROR";

export type PermissionCheckResult = {
  readonly hasPermission: boolean;
  readonly reason?: PermissionDenyReason;
  readonly communityId?: number;
};

export interface ICommandPermissionGuard {
  check(
    interaction: CommandOrModalInteraction,
    commandCategoryType: number,
    commandType: number,
    featureNameOverride?: string | null,
  ): Promise<PermissionCheckResult>;
}

export type ICheckCommandPermission = (
  interaction: CommandOrModalInteraction,
  backendApiClient: IBackendApiClient,
  commandCategoryType: number,
  commandType: number,
  featureNameOverride?: string | null,
  logger?: Pick<Logger, "error" | "warn">,
) => Promise<PermissionCheckResult>;
