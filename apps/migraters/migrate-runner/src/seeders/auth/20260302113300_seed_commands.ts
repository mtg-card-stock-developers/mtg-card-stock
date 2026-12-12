import { CommandsConst } from "@mtg-card-stock/core/entities/constants";
import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    if (CommandsConst.Commands.length === 0) return;

    const values = CommandsConst.Commands.map(
      (c) =>
        sql`(${c.commandCategoryType}, ${c.commandType}, ${c.name}, NOW(), NOW())`,
    );
    const joined = sql.join(values, sql`, `);

    await db.execute(sql`
      INSERT INTO Commands (commandCategoryType, commandType, name, createdAt, updatedAt)
      VALUES ${joined}
      ON DUPLICATE KEY UPDATE 
        name = VALUES(name),
        updatedAt = NOW()
    `);
  },

  async down(db: MySql2Database): Promise<void> {
    await db.execute(sql`TRUNCATE TABLE Commands`);
  },
};
