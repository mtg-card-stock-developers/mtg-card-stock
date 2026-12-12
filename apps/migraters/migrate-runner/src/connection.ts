import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import { loadLocalConfig } from "./infrastructure/config/Loaders.js";

// ----------------------------------------------------------------
// DB Connection
// ----------------------------------------------------------------

export async function createConnection(): Promise<{
  db: MySql2Database;
  connection: mysql.Connection;
}> {
  const config = await loadLocalConfig();
  const connection = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
  });
  const db = drizzle({ client: connection });
  return { db, connection };
}
