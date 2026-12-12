import type { DatabaseConnectionConfig } from "@mtg-card-stock/core/config";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import type { Container } from "inversify";
import mysql, { type Pool } from "mysql2/promise";
import { RepoTypes } from "../../bootstrap/DIContainerTypes.js";
import type { ITransaction } from "../interfaces/ITransaction.js";
import { DrizzleTransaction } from "./DrizzleTransaction.js";

export function createMysqlPoolAndDb(dbConfig: DatabaseConnectionConfig): {
  pool: Pool;
  db: MySql2Database;
} {
  const pool = mysql.createPool({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    waitForConnections: true,
    connectionLimit: dbConfig.connectionLimit ?? 10,
    queueLimit: dbConfig.queueLimit ?? 0,
  });
  const db = drizzle(pool);
  return { pool, db };
}

/**
 * DI コンテナに対して MySQL コネクションプール・Drizzle インスタンス・DrizzleTransaction を一括登録する。
 */
export function bindMysqlDatabase(
  container: Container,
  dbConfig: DatabaseConnectionConfig,
): { pool: Pool; db: MySql2Database } {
  const { pool, db } = createMysqlPoolAndDb(dbConfig);
  container.bind(RepoTypes.DatabaseConnector).toConstantValue(db);
  container.bind(RepoTypes.ConnectionPool).toConstantValue(pool);
  container
    .bind<ITransaction>(RepoTypes.Transaction)
    .to(DrizzleTransaction)
    .inSingletonScope();
  return { pool, db };
}
