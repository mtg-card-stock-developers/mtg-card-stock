import {
  bigint,
  datetime,
  foreignKey,
  int,
  mysqlTable,
  text,
  tinyint,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// ── BotFeatures ──────────────────────────────────────────────
export const botFeatures = mysqlTable("BotFeatures", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  description: text("description"),
  createdAt: datetime("createdAt").notNull(),
  updatedAt: datetime("updatedAt").notNull(),
});

// ── FeatureToggles ───────────────────────────────────────────
export const featureToggles = mysqlTable(
  "FeatureToggles",
  {
    id: int("id").primaryKey().autoincrement(),
    botFeatureId: int("botFeatureId").notNull(),
    communityId: int("communityId").notNull(),
    isEnabled: tinyint("isEnabled").notNull().default(0),
    createdAt: datetime("createdAt").notNull(),
    updatedAt: datetime("updatedAt").notNull(),
  },
  (table) => [
    uniqueIndex("uq_feature_toggles").on(table.botFeatureId, table.communityId),
    foreignKey({
      columns: [table.botFeatureId],
      foreignColumns: [botFeatures.id],
      name: "fk_feature_toggles_bot_feature",
    }),
  ],
);
