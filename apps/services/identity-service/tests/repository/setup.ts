/**
 * Repository インテグレーションテスト用セットアップ。
 * testcontainers で MySQL コンテナを起動し、Drizzle ORM で接続する。
 */
import "reflect-metadata";
import {
  MySqlContainer,
  type StartedMySqlContainer,
} from "@testcontainers/mysql";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

let container: StartedMySqlContainer;
let pool: mysql.Pool;
let db: MySql2Database;

/**
 * テーブル作成 DDL（schema.ts に合わせた定義）
 */
const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS Communities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clientType INT NOT NULL,
    clientId BIGINT NOT NULL,
    batchStatus INT NOT NULL,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL,
    deletedAt DATETIME,
    UNIQUE INDEX uq_communities_client (clientType, clientId)
);

CREATE TABLE IF NOT EXISTS Channels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clientType INT NOT NULL,
    clientId BIGINT NOT NULL,
    channelType INT NOT NULL,
    communityId INT NOT NULL,
    batchStatus INT NOT NULL,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL,
    deletedAt DATETIME,
    UNIQUE INDEX uq_channels_client (clientType, clientId, communityId),
    INDEX idx_channels_community (communityId)
);

CREATE TABLE IF NOT EXISTS Roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clientType INT NOT NULL,
    clientId BIGINT NOT NULL,
    communityId INT NOT NULL,
    batchStatus INT NOT NULL,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL,
    deletedAt DATETIME,
    UNIQUE INDEX uq_roles_client (clientType, clientId, communityId),
    INDEX idx_roles_community (communityId)
);

CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clientType INT NOT NULL,
    clientId BIGINT NOT NULL,
    userType INT NOT NULL,
    communityId INT NOT NULL,
    batchStatus INT NOT NULL,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL,
    deletedAt DATETIME,
    UNIQUE INDEX uq_users_client (clientType, clientId, communityId),
    INDEX idx_users_community (communityId)
);

CREATE TABLE IF NOT EXISTS Messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clientType INT NOT NULL,
    clientId BIGINT NOT NULL,
    communityId INT NOT NULL,
    channelId INT NOT NULL,
    userId INT NOT NULL,
    batchStatus INT NOT NULL,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL,
    deletedAt DATETIME,
    UNIQUE INDEX uq_messages_client (clientType, clientId, communityId),
    INDEX idx_messages_community (communityId),
    INDEX idx_messages_user (userId),
    INDEX idx_messages_channel (channelId)
);
`;

/**
 * MySQL コンテナを起動してテーブルを作成する。
 * before() フックで呼び出す。
 */
export async function setupDatabase(): Promise<void> {
  container = await new MySqlContainer("mysql:8.4")
    .withDatabase("test_identity")
    .withRootPassword("root")
    .start();

  pool = mysql.createPool({
    host: container.getHost(),
    port: container.getPort(),
    user: "root",
    password: "root",
    database: "test_identity",
    multipleStatements: true,
  });

  // テーブル作成
  const conn = await pool.getConnection();
  await conn.query(CREATE_TABLES_SQL);
  conn.release();

  db = drizzle(pool);
}

/**
 * テスト用の Drizzle DB インスタンスを取得する。
 */
export function getDb(): MySql2Database {
  return db;
}

/**
 * テーブルのデータを全削除する（テスト間の独立性確保）。
 */
export async function truncateTables(): Promise<void> {
  const conn = await pool.getConnection();
  await conn.query("SET FOREIGN_KEY_CHECKS = 0");
  await conn.query("TRUNCATE TABLE Communities");
  await conn.query("TRUNCATE TABLE Channels");
  await conn.query("TRUNCATE TABLE Roles");
  await conn.query("TRUNCATE TABLE Users");
  await conn.query("TRUNCATE TABLE Messages");
  await conn.query("SET FOREIGN_KEY_CHECKS = 1");
  conn.release();
}

/**
 * コンテナとプールを停止する。
 * after() フックで呼び出す。
 */
export async function teardownDatabase(): Promise<void> {
  if (pool) await pool.end();
  if (container) await container.stop();
}
