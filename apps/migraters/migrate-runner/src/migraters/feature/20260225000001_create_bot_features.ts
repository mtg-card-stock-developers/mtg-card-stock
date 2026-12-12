import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE BotFeatures (
                id          INT          NOT NULL AUTO_INCREMENT,
                name        VARCHAR(255) NOT NULL,
                description TEXT         DEFAULT NULL,
                createdAt   DATETIME     NOT NULL,
                updatedAt   DATETIME     NOT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uq_bot_features_name (name)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS BotFeatures`);
  },
};
