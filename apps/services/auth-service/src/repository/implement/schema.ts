import {
  datetime,
  index,
  int,
  mysqlTable,
  primaryKey,
  tinyint,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// ── Roles ───────────────────────────────────────────────────
// Roles テーブルは mtg_card_stock_identity で一元管理するように変更されたため削除されました。
// RoleIdの参照(RolesPredefinedRoles, RolesCustomRoles等)については、
// アプリケーション層で mtg_card_stock_identity 側の存在を保証します。

// ── PredefinedRoles ─────────────────────────────────────────
export const predefinedRoles = mysqlTable("PredefinedRoles", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: datetime("createdAt").notNull(),
  updatedAt: datetime("updatedAt").notNull(),
});

// ── PredefinedRolesCommands ─────────────────────────────────
// FK: predefinedRolesId → PredefinedRoles.id (アプリ層で制約を保証。Drizzle の .references() は
//     MySQL の外部キー構文がマイグレーションランナー側で管理されるため、ここでは注釈に留める)
export const predefinedRolesCommands = mysqlTable(
  "PredefinedRolesCommands",
  {
    predefinedRolesId: int("predefinedRolesId").notNull(),
    commandCategoryType: int("commandCategoryType").notNull(),
    commandType: int("commandType").notNull(),
    isAllow: tinyint("isAllow").notNull().default(1),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [
        table.predefinedRolesId,
        table.commandCategoryType,
        table.commandType,
      ],
    }),
  ],
);

// ── RolesPredefinedRoles ────────────────────────────────────
// FK: roleId → Roles.id, predefinedRolesId → PredefinedRoles.id (アプリ層で保証)
// M-3: uk_roles_predefined_roles により (communityId, roleId) の一意性を DB レベルで保証する。
export const rolesPredefinedRoles = mysqlTable(
  "RolesPredefinedRoles",
  {
    id: int("id").primaryKey().autoincrement(),
    roleId: int("roleId").notNull(),
    predefinedRolesId: int("predefinedRolesId").notNull(),
    communityId: int("communityId").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uk_roles_predefined_roles").on(
      table.communityId,
      table.roleId,
    ),
    index("idx_roles_predefined_roles_role").on(table.roleId),
    index("idx_roles_predefined_roles_community").on(table.communityId),
  ],
);

// ── RolesCustomRoles ────────────────────────────────────────
// FK: roleId → Roles.id, customRoleId → CustomRoles.id (アプリ層で保証)
// M-3: uk_roles_custom_roles により (communityId, roleId) の一意性を DB レベルで保証する。
export const rolesCustomRoles = mysqlTable(
  "RolesCustomRoles",
  {
    id: int("id").primaryKey().autoincrement(),
    communityId: int("communityId").notNull(),
    roleId: int("roleId").notNull(),
    customRoleId: int("customRoleId").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uk_roles_custom_roles").on(table.communityId, table.roleId),
    index("idx_roles_custom_roles_role").on(table.roleId),
    index("idx_roles_custom_roles_community").on(table.communityId),
  ],
);

// ── CustomRoles ─────────────────────────────────────────────
export const customRoles = mysqlTable(
  "CustomRoles",
  {
    id: int("id").primaryKey().autoincrement(),
    communityId: int("communityId").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [index("idx_custom_roles_community").on(table.communityId)],
);

// ── CustomRolesCommands ─────────────────────────────────────
// FK: customRoleId → CustomRoles.id (アプリ層で保証)
// M-6: uk_custom_roles_commands により (communityId, customRoleId, commandCategoryType, commandType) の
//      組み合わせを一意にし、updateOrCreate の ON DUPLICATE KEY UPDATE が正しく機能する。
export const customRolesCommands = mysqlTable(
  "CustomRolesCommands",
  {
    id: int("id").primaryKey().autoincrement(),
    communityId: int("communityId").notNull(),
    customRoleId: int("customRoleId").notNull(),
    commandCategoryType: int("commandCategoryType").notNull(),
    commandType: int("commandType").notNull(),
    isAllow: tinyint("isAllow").notNull().default(0),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uk_custom_roles_commands").on(
      table.communityId,
      table.customRoleId,
      table.commandCategoryType,
      table.commandType,
    ),
    index("idx_custom_roles_commands_custom_role").on(table.customRoleId),
    index("idx_custom_roles_commands_community").on(table.communityId),
  ],
);

// ── Commands ────────────────────────────────────────────────
export const commands = mysqlTable(
  "Commands",
  {
    commandCategoryType: int("commandCategoryType").notNull(),
    commandType: int("commandType").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.commandCategoryType, table.commandType] }),
  ],
);
