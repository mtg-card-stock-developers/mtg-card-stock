import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE Communities (
                id          INT          NOT NULL AUTO_INCREMENT,
                clientType  INT          NOT NULL,
                clientId    BIGINT       NOT NULL,
                batchStatus INT          NOT NULL,
                createdAt   DATETIME     NOT NULL,
                updatedAt   DATETIME     NOT NULL,
                deletedAt   DATETIME     DEFAULT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uq_communities_client (clientType, clientId)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS Communities`);
  },
};
