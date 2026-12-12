# @mtg-card-stock/service-shared

`backend-api`（BFF Gateway）および全バックエンドマイクロサービス（`utility`, `identity`, `auth`, `feature`）が共通利用する **gRPC サーバー／クライアント・Drizzle トランザクション・起動ブートストラップ基盤パッケージ** です。

`@mtg-card-stock/core` を純粋なドメインプリミティブ・設定層に保ったまま、Gateway 側の `@mtg-card-stock/discord-shared` と対になる形でバックエンドインフラ層の重複ボイラープレートを集約しています。

---

## 概要

| 項目         | 内容                                                                                                                |
| :----------- | :------------------------------------------------------------------------------------------------------------------ |
| パッケージ名 | `@mtg-card-stock/service-shared`                                                                                     |
| ディレクトリ | `packages/service-shared`                                                                                           |
| パッケージ層 | Shared Package (Backend Service & BFF Shared Infrastructure)                                                        |
| 主な依存     | `@mtg-card-stock/core`, `@mtg-card-stock/contracts`, `@grpc/grpc-js`, `grpc-health-check`, `drizzle-orm`, `inversify` |
| テスト       | Vitest                                                                                                              |

---

## サブパスエクスポートと主要コンポーネント

### 1. `@mtg-card-stock/service-shared/grpc`

- **`BaseGrpcServer` ＆ `IGrpcServer`**:
  - Proto ロード（`loadGrpcServiceConstructor`）、RPC メソッドマッピング、`grpc-health-check`（`SERVING` / `NOT_SERVING`）、TLS / Insecure バインド、Graceful Shutdown を共通提供します。
- **`BaseGrpcClient`**:
  - クライアント初期化 Promise キャッシュ（並行リクエスト時の二重生成防止）と、`GrpcRequest` / `GrpcResponse` エンベロープ送受信・ドメイン例外復元（`restoreAppErrorFromResult`）を提供します。
- **`createLoggingInterceptor`**:
  - OpenTelemetry のアクティブ Span から `traceId` を抽出し、Pino 構造化ログへ開始・完了・失敗および所要時間（`durationMs`）を記録します。
- **`handleGrpcCall` / `toGrpcError` / `toGatewayGrpcError` / `toGrpcServiceError`**:
  - 業務例外（`ValidationError`, `NotFoundError`, `AlreadyExistsError`, `PermissionDeniedError`, `ExternalServiceError`）と永続化障害（`RepositoryError`）を厳密に区別してエンベロープまたは gRPC ステータスへ変換します。

### 2. `@mtg-card-stock/service-shared/database`

- **`TransactionContext` ＆ `DrizzleTransaction`**:
  - `AsyncLocalStorage` を用いてアクティブトランザクションを Repository 層へ透過伝播します（`resolveDb(this.db)`）。
- **`BaseLogic`**:
  - `execute()`（トランザクション付き実行）および `query()`（読み取り実行）を提供し、内部で発生したドメイン例外（`AppError` 派生）は握り潰さずそのまま透過させ、DB・未知の障害のみログ出力の上 `RepositoryError` にラップします。
- **`bindMysqlDatabase` / `createMysqlPoolAndDb`**:
  - MySQL コネクションプール・Drizzle インスタンス・`DrizzleTransaction` の DI 登録を一括で行います。

### 3. `@mtg-card-stock/service-shared/bootstrap`

- **`CommonTypes` / `ServerTypes` / `RepoTypes`**:
  - 全サービス横断で統一された Inversify DI シンボル定義を提供します。
- **`runServiceBootstrap`**:
  - `unhandledRejection` / `uncaughtException` ハンドラ登録、`GrpcServerStartDto` によるサーバー起動、`SIGTERM` / `SIGINT` 受信時の gRPC サーバー停止および MySQL プール切断を一元管理します。

---

## ディレクトリ構造

```text
packages/service-shared/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── index.ts
│   ├── bootstrap/
│   │   ├── DIContainerTypes.ts
│   │   ├── runServiceBootstrap.ts
│   │   └── index.ts
│   ├── grpc/
│   │   ├── implement/
│   │   │   ├── BaseGrpcClient.ts
│   │   │   ├── BaseGrpcServer.ts
│   │   │   ├── grpcErrors.ts
│   │   │   ├── grpcWrapper.ts
│   │   │   └── loggingInterceptor.ts
│   │   ├── interfaces/
│   │   │   ├── IGrpcServer.ts
│   │   │   └── ILoggingInterceptor.ts
│   │   └── index.ts
│   └── database/
│       ├── implement/
│       │   ├── BaseLogic.ts
│       │   ├── createMysqlDatabase.ts
│       │   ├── DrizzleTransaction.ts
│       │   └── TransactionContext.ts
│       ├── interfaces/
│       │   └── ITransaction.ts
│       └── index.ts
└── tests/
    ├── database.test.ts
    └── grpc.test.ts
```

---

## コマンド

```bash
# 型チェック / 単体テスト
pnpm --filter @mtg-card-stock/service-shared typecheck
pnpm --filter @mtg-card-stock/service-shared test
```
