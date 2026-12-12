import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE Messages (
                id          INT          NOT NULL AUTO_INCREMENT,
                clientType  INT          NOT NULL,
                clientId    BIGINT       NOT NULL,
                communityId INT          NOT NULL,
                channelId   INT          NOT NULL,
                userId      INT          NOT NULL,
                batchStatus INT          NOT NULL,
                createdAt   DATETIME     NOT NULL,
                updatedAt   DATETIME     NOT NULL,
                deletedAt   DATETIME     DEFAULT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uq_messages_client (clientType, clientId, communityId),
                KEY idx_messages_community (communityId),
                KEY idx_messages_user (userId),
                KEY idx_messages_channel (channelId),
                CONSTRAINT fk_messages_community FOREIGN KEY (communityId) REFERENCES Communities (id),
                CONSTRAINT fk_messages_user FOREIGN KEY (userId) REFERENCES Users (id),
                CONSTRAINT fk_messages_channel FOREIGN KEY (channelId) REFERENCES Channels (id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS Messages`);
  },
};
