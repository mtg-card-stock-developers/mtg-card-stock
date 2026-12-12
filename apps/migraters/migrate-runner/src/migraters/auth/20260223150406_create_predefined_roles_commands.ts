import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE PredefinedRolesCommands (
                predefinedRolesId     INT          NOT NULL,
                commandCategoryType   INT          NOT NULL,
                commandType           INT          NOT NULL,
                isAllow               TINYINT(1)   NOT NULL DEFAULT 1,
                createdAt             DATETIME     NOT NULL,
                updatedAt             DATETIME     NOT NULL,
                PRIMARY KEY (predefinedRolesId, commandCategoryType, commandType)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS PredefinedRolesCommands`);
  },
};
