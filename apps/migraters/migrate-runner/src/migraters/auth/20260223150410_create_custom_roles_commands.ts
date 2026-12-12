import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE CustomRolesCommands (
                id                    INT          NOT NULL AUTO_INCREMENT,
                communityId           INT          NOT NULL,
                customRoleId          INT          NOT NULL,
                commandCategoryType   INT          NOT NULL,
                commandType           INT          NOT NULL,
                isAllow               TINYINT(1)   NOT NULL DEFAULT 0,
                createdAt             DATETIME     NOT NULL,
                updatedAt             DATETIME     NOT NULL,
                deletedAt             DATETIME     DEFAULT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uk_custom_roles_commands (communityId, customRoleId, commandCategoryType, commandType),
                KEY idx_custom_roles_commands_custom_role (customRoleId),
                KEY idx_custom_roles_commands_community (communityId)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS CustomRolesCommands`);
  },
};
