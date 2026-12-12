import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE FeatureToggles (
                id              INT          NOT NULL AUTO_INCREMENT,
                botFeatureId    INT          NOT NULL,
                communityId     INT          NOT NULL,
                isEnabled       TINYINT(1)   NOT NULL DEFAULT 0,
                createdAt       DATETIME     NOT NULL,
                updatedAt       DATETIME     NOT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uq_feature_toggles (botFeatureId, communityId),
                CONSTRAINT fk_feature_toggles_bot_feature
                    FOREIGN KEY (botFeatureId) REFERENCES BotFeatures (id)
                    ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS FeatureToggles`);
  },
};
