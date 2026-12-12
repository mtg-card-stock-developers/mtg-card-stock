import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    await db.execute(sql`
            CREATE TABLE RolesPredefinedRoles (
                id                INT          NOT NULL AUTO_INCREMENT,
                roleId            INT          NOT NULL,
                predefinedRolesId INT          NOT NULL,
                createdAt         DATETIME     NOT NULL,
                updatedAt         DATETIME     NOT NULL,
                deletedAt         DATETIME     DEFAULT NULL,
                communityId       INT          NOT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY uk_roles_predefined_roles (communityId, roleId),
                KEY idx_roles_predefined_roles_role (roleId),
                KEY idx_roles_predefined_roles_community (communityId)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`DROP TABLE IF EXISTS RolesPredefinedRoles`);
  },
};
