import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";

export default {
  async up(db: MySql2Database): Promise<void> {
    // feature toggle はコマンドごとではなく機能カテゴリ(utility, role, systemなど)ごとに設定する
    const features = [
      { name: "utility", description: "ユーティリティ機能（waiwaiなど）" },
      { name: "role", description: "ロール・権限管理機能（role-*）" },
    ];

    const values = features.map(
      (f) => sql`(${f.name}, ${f.description}, NOW(), NOW())`,
    );
    const joined = sql.join(values, sql`, `);

    await db.execute(sql`
      INSERT INTO BotFeatures (name, description, createdAt, updatedAt)
      VALUES ${joined}
      ON DUPLICATE KEY UPDATE 
        description = VALUES(description),
        updatedAt = NOW()
    `);
  },

  async down(db: MySql2Database): Promise<void> {
    const names = ["utility", "role"];
    const joined = sql.join(
      names.map((n) => sql`${n}`),
      sql`, `,
    );
    await db.execute(sql`DELETE FROM BotFeatures WHERE name IN (${joined})`);
  },
};
