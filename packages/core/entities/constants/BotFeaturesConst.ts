import { CommandCategoryType } from "../vo/index.js";

export const BotFeaturesConst = {
  Names: {
    UTILITY: "utility",
    ROLE: "role",
    SYSTEM: "system",
  },
  SeedFeatures: [
    { name: "utility", description: "ユーティリティ機能（waiwaiなど）" },
    { name: "role", description: "ロール・権限管理機能（role-*）" },
  ],
} as const;

export type BotFeatureKey =
  (typeof BotFeaturesConst.Names)[keyof typeof BotFeaturesConst.Names];

/**
 * CommandCategoryType の数値から対応する Feature Toggle 名を返す。
 * System カテゴリ（feature-toggle 自身）は機能フラグ制御対象外のため null を返す。
 */
export function getFeatureNameByCategory(categoryType: number): string | null {
  if (categoryType === CommandCategoryType.Basic.getValue()) {
    return BotFeaturesConst.Names.UTILITY;
  }
  if (categoryType === CommandCategoryType.Role.getValue()) {
    return BotFeaturesConst.Names.ROLE;
  }
  if (categoryType === CommandCategoryType.System.getValue()) {
    return null;
  }
  return null;
}
