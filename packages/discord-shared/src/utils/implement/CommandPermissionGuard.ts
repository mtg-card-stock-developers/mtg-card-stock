import { getFeatureNameByCategory } from "@mtg-card-stock/core/entities/constants";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { SHARED_DI_TYPES } from "../../DITypes.js";
import type { IBackendApiClient } from "../../infrastructure/interfaces/IBackendApiClient.js";
import type { CommandOrModalInteraction } from "../../presenter/interfaces/ICommandPresenter.js";
import type {
  ICheckCommandPermission,
  ICommandPermissionGuard,
  PermissionCheckResult,
} from "../interfaces/ICommandPermissionGuard.js";

export { getFeatureNameByCategory };

/**
 * コマンド実行権限をチェックする共通ユーティリティ関数。
 * - 機能トグルがOFFの場合はサーバーオーナーであっても `FEATURE_DISABLED` で拒否
 * - サーバーオーナーであれば無条件許可（`communityId` も解決して返却）
 * - それ以外は `backendApiClient` を通じて CustomRole → PredefinedRole の順で権限照会
 * - バックエンド通信障害時は `Logger` にエラー出力し `reason: "BACKEND_ERROR"` を返却
 */
export const checkCommandPermission: ICheckCommandPermission = async (
  interaction: CommandOrModalInteraction,
  backendApiClient: IBackendApiClient,
  commandCategoryType: number,
  commandType: number,
  featureNameOverride?: string | null,
  logger?: Pick<Logger, "error" | "warn">,
): Promise<PermissionCheckResult> => {
  if (!interaction.guildId) {
    return { hasPermission: false, reason: "NO_PERMISSION" };
  }

  try {
    const featureName =
      featureNameOverride !== undefined
        ? featureNameOverride
        : getFeatureNameByCategory(commandCategoryType);

    if (featureName) {
      const enabledFeatures = await backendApiClient.getEnabledFeatures(
        interaction.guildId,
      );
      if (!enabledFeatures.includes(featureName)) {
        return { hasPermission: false, reason: "FEATURE_DISABLED" };
      }
    }

    const communityId = await backendApiClient.communityGetId(
      interaction.guildId,
    );

    if (
      interaction.guild &&
      interaction.user.id === interaction.guild.ownerId
    ) {
      return communityId !== undefined
        ? { hasPermission: true, communityId }
        : { hasPermission: true };
    }

    if (!communityId) {
      return { hasPermission: false, reason: "NO_PERMISSION" };
    }

    const userRoleClientIds: bigint[] = [BigInt(interaction.user.id)];

    const member = interaction.member;
    if (member && "roles" in member) {
      if (Array.isArray(member.roles)) {
        for (const roleId of member.roles) {
          userRoleClientIds.push(BigInt(roleId));
        }
      } else if (
        member.roles &&
        typeof member.roles === "object" &&
        "cache" in member.roles
      ) {
        const roleMap = member.roles.cache;
        for (const [roleId] of roleMap) {
          userRoleClientIds.push(BigInt(roleId));
        }
      }
    }

    const userRoleIds = (
      await Promise.all(
        userRoleClientIds.map((clientId) =>
          backendApiClient.getRoleIdByCommunityIdAndClientId(
            communityId,
            clientId,
          ),
        ),
      )
    ).filter((id): id is number => id != null);

    const hasCustomRolePermission =
      await backendApiClient.checkCustomRolePermission(
        communityId,
        userRoleIds,
        commandCategoryType,
        commandType,
      );

    if (hasCustomRolePermission) {
      return { hasPermission: true, communityId };
    }

    const hasPredefinedRolePermission =
      await backendApiClient.checkPredefinedRolePermission(
        communityId,
        userRoleIds,
        commandCategoryType,
        commandType,
      );

    if (hasPredefinedRolePermission) {
      return { hasPermission: true, communityId };
    }

    return { hasPermission: false, reason: "NO_PERMISSION", communityId };
  } catch (error) {
    logger?.error(
      {
        err: error,
        guildId: interaction.guildId,
        commandCategoryType,
        commandType,
      },
      "Failed to check command permission due to backend error",
    );
    return { hasPermission: false, reason: "BACKEND_ERROR" };
  }
};

@injectable()
export class CommandPermissionGuard implements ICommandPermissionGuard {
  constructor(
    @inject(SHARED_DI_TYPES.BackendApiClient)
    private readonly backendApiClient: IBackendApiClient,
    @inject(SHARED_DI_TYPES.Logger)
    private readonly logger: Logger,
  ) {}

  check(
    interaction: CommandOrModalInteraction,
    commandCategoryType: number,
    commandType: number,
    featureNameOverride?: string | null,
  ): Promise<PermissionCheckResult> {
    return checkCommandPermission(
      interaction,
      this.backendApiClient,
      commandCategoryType,
      commandType,
      featureNameOverride,
      this.logger,
    );
  }
}
