import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE Users (
                id          INT          NOT NULL AUTO_INCREMENT,
                clientType  INT          NOT NULL,
                clientId    BIGINT       NOT NULL,
                userType    INT          NOT NULL,
                communityId INT          NOT NULL,
                batchStatus INT          NOT NULL,
                createdAt   DATETIME     NOT NULL,
                updatedAt   DATETIME     NOT NULL,
                deletedAt   DATETIME     DEFAULT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uq_users_client (clientType, clientId, communityId),
                KEY idx_users_community (communityId),
                CONSTRAINT fk_users_community FOREIGN KEY (communityId) REFERENCES Communities (id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS Users`);
  },
};
