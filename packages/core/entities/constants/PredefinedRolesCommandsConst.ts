import { CommandCategoryType, CommandType } from "../vo/index.js";

export const PredefinedRolesCommandsConst: {
  PredefinedRolesCommands: {
    predefinedRolesId: number;
    commandCategoryType: number;
    commandType: number;
    isAllow: boolean;
  }[];
} = {
  PredefinedRolesCommands: [
    // root (id: 1) — 全コマンド許可
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.Basic.getValue(),
      commandType: CommandType.Waiwai.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleCreate.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleDelete.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RolePerm.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleBind.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleSysbind.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 1,
      commandCategoryType: CommandCategoryType.System.getValue(),
      commandType: CommandType.FeatureToggle.getValue(),
      isAllow: true,
    },

    // admin (id: 2) — 基本コマンド・機能トグル許可、ロール管理はデフォルト拒否
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.Basic.getValue(),
      commandType: CommandType.Waiwai.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleCreate.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleDelete.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RolePerm.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleBind.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleSysbind.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 2,
      commandCategoryType: CommandCategoryType.System.getValue(),
      commandType: CommandType.FeatureToggle.getValue(),
      isAllow: true,
    },

    // member (id: 3) — 基本コマンド許可
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.Basic.getValue(),
      commandType: CommandType.Waiwai.getValue(),
      isAllow: true,
    },
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleCreate.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleDelete.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RolePerm.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleBind.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleSysbind.getValue(),
      isAllow: false,
    },
    {
      predefinedRolesId: 3,
      commandCategoryType: CommandCategoryType.System.getValue(),
      commandType: CommandType.FeatureToggle.getValue(),
      isAllow: false,
    },
  ],
};
