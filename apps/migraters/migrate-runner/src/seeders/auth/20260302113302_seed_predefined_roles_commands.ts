import { PredefinedRolesCommandsConst } from "@mtg-card-stock/core/entities/constants";
import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    if (PredefinedRolesCommandsConst.PredefinedRolesCommands.length === 0)
      return;

    const values = PredefinedRolesCommandsConst.PredefinedRolesCommands.map(
      (prc) =>
        sql`(${prc.predefinedRolesId}, ${prc.commandCategoryType}, ${prc.commandType}, ${prc.isAllow ? 1 : 0}, NOW(), NOW())`,
    );
    const joined = sql.join(values, sql`, `);

    await db.execute(sql`
      INSERT INTO PredefinedRolesCommands (predefinedRolesId, commandCategoryType, commandType, isAllow, createdAt, updatedAt)
      VALUES ${joined}
      ON DUPLICATE KEY UPDATE 
        isAllow = VALUES(isAllow),
        updatedAt = NOW()
    `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`TRUNCATE TABLE PredefinedRolesCommands`);
  },
};
