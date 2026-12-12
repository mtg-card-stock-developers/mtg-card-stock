import {
  bigint,
  datetime,
  foreignKey,
  index,
  int,
  mysqlTable,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

// ── Communities ──────────────────────────────────────────────
export const communities = mysqlTable(
  "Communities",
  {
    id: int("id").primaryKey().autoincrement(),
    clientType: int("clientType").notNull(),
    clientId: bigint("clientId", { mode: "bigint" }).notNull(),
    batchStatus: int("batchStatus").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uq_communities_client").on(table.clientType, table.clientId),
  ],
);

// ── Channels ────────────────────────────────────────────────
export const channels = mysqlTable(
  "Channels",
  {
    id: int("id").primaryKey().autoincrement(),
    clientType: int("clientType").notNull(),
    clientId: bigint("clientId", { mode: "bigint" }).notNull(),
    channelType: int("channelType").notNull(),
    communityId: int("communityId").notNull(),
    batchStatus: int("batchStatus").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uq_channels_client").on(
      table.clientType,
      table.clientId,
      table.communityId,
    ),
    index("idx_channels_community").on(table.communityId),
    foreignKey({
      columns: [table.communityId],
      foreignColumns: [communities.id],
      name: "fk_channels_community",
    }),
  ],
);

// ── Roles ───────────────────────────────────────────────────
export const roles = mysqlTable(
  "Roles",
  {
    id: int("id").primaryKey().autoincrement(),
    clientType: int("clientType").notNull(),
    clientId: bigint("clientId", { mode: "bigint" }).notNull(),
    communityId: int("communityId").notNull(),
    batchStatus: int("batchStatus").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uq_roles_client").on(
      table.clientType,
      table.clientId,
      table.communityId,
    ),
    index("idx_roles_community").on(table.communityId),
    foreignKey({
      columns: [table.communityId],
      foreignColumns: [communities.id],
      name: "fk_roles_community",
    }),
  ],
);

// ── Users ───────────────────────────────────────────────────
export const users = mysqlTable(
  "Users",
  {
    id: int("id").primaryKey().autoincrement(),
    clientType: int("clientType").notNull(),
    clientId: bigint("clientId", { mode: "bigint" }).notNull(),
    userType: int("userType").notNull(),
    communityId: int("communityId").notNull(),
    batchStatus: int("batchStatus").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uq_users_client").on(
      table.clientType,
      table.clientId,
      table.communityId,
    ),
    index("idx_users_community").on(table.communityId),
    foreignKey({
      columns: [table.communityId],
      foreignColumns: [communities.id],
      name: "fk_users_community",
    }),
  ],
);

// ── Messages ────────────────────────────────────────────────
export const messages = mysqlTable(
  "Messages",
  {
    id: int("id").primaryKey().autoincrement(),
    clientType: int("clientType").notNull(),
    clientId: bigint("clientId", { mode: "bigint" }).notNull(),
    communityId: int("communityId").notNull(),
    channelId: int("channelId").notNull(),
    userId: int("userId").notNull(),
    batchStatus: int("batchStatus").notNull(),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
    deletedAt: datetime("deletedAt"),
  },
  (table) => [
    uniqueIndex("uq_messages_client").on(
      table.clientType,
      table.clientId,
      table.communityId,
    ),
    index("idx_messages_community").on(table.communityId),
    index("idx_messages_user").on(table.userId),
    index("idx_messages_channel").on(table.channelId),
    foreignKey({
      columns: [table.communityId],
      foreignColumns: [communities.id],
      name: "fk_messages_community",
    }),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "fk_messages_user",
    }),
    foreignKey({
      columns: [table.channelId],
      foreignColumns: [channels.id],
      name: "fk_messages_channel",
    }),
  ],
);
