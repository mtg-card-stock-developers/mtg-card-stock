import { CommandCategoryType, CommandType } from "../vo/index.js";

export const CommandsConst: {
  Commands: {
    name: string;
    commandCategoryType: number;
    commandType: number;
  }[];
  CategoryNames: { [key: number]: string };
} = {
  CategoryNames: {
    [CommandCategoryType.Basic.getValue()]: "基本コマンド",
    [CommandCategoryType.Role.getValue()]: "ロール",
    [CommandCategoryType.System.getValue()]: "システム",
  },
  Commands: [
    {
      name: "waiwai",
      commandCategoryType: CommandCategoryType.Basic.getValue(),
      commandType: CommandType.Waiwai.getValue(),
    },
    {
      name: "role-create",
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleCreate.getValue(),
    },
    {
      name: "role-delete",
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleDelete.getValue(),
    },
    {
      name: "role-perm",
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RolePerm.getValue(),
    },
    {
      name: "role-bind",
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleBind.getValue(),
    },
    {
      name: "role-sysbind",
      commandCategoryType: CommandCategoryType.Role.getValue(),
      commandType: CommandType.RoleSysbind.getValue(),
    },
    {
      name: "feature-toggle",
      commandCategoryType: CommandCategoryType.System.getValue(),
      commandType: CommandType.FeatureToggle.getValue(),
    },
  ],
};
