import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE RolesCustomRoles (
                id            INT          NOT NULL AUTO_INCREMENT,
                communityId   INT          NOT NULL,
                roleId        INT          NOT NULL,
                customRoleId  INT          NOT NULL,
                createdAt     DATETIME     NOT NULL,
                updatedAt     DATETIME     NOT NULL,
                deletedAt     DATETIME     DEFAULT NULL,
                PRIMARY KEY (id),\n                UNIQUE KEY uk_roles_custom_roles (communityId, roleId),\n                KEY idx_roles_custom_roles_role (roleId),\n                KEY idx_roles_custom_roles_community (communityId)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS RolesCustomRoles`);
  },
};
