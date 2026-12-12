import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE Commands (
                commandCategoryType   INT              NOT NULL,
                commandType           INT              NOT NULL,
                name                  VARCHAR(255)     NOT NULL,
                createdAt             DATETIME         NOT NULL,
                updatedAt             DATETIME         NOT NULL,
                PRIMARY KEY (commandCategoryType, commandType)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS Commands`);
  },
};
