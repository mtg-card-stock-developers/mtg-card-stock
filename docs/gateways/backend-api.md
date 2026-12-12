# backend-api

Discord Bot（`discord-operation-receiver` 等）からの gRPC リクエストを一元的に受け付け、内部の 4 つのバックエンドマイクロサービスへルーティングする BFF（Backend For Frontend）gRPC ゲートウェイです。

---

## 概要

| 項目                | 内容                                                     |
| :------------------ | :------------------------------------------------------- |
| パッケージ名        | `@mtg-card-stock/backend-api`                             |
| ディレクトリ        | `apps/gateways/backend-api`                              |
| パッケージ層        | Gateway (BFF Reverse Proxy)                              |
| プロトコル / ポート | gRPC (`backend.proto` / 各サービス proto 中継) / `50051` |
| 言語 / ランタイム   | TypeScript (ESM) / Node.js 24                            |
| DI / ロガー         | Inversify / Pino (+ OpenTelemetry)                       |
| ビルド / テスト     | Vite (esbuild SSR) / Vitest                              |

---

## 機能と設計ハイライト

### 1. BFF gRPC リバースプロキシ

- 外部クライアントに内部マイクロサービス（`:50052`〜`:50055`）を直接公開せず、`backend-api` (`:50051`) を単一エントリポイントとして提供します。

### 2. 管理系 API の保護とエラー透過伝播

- `SetFeatureToggle` 等の管理操作 RPC に対して `x-api-key` メタデータ（`ADMIN_API_KEY`）の照合を行い、未認可アクセスを `UNAUTHENTICATED` / `PERMISSION_DENIED` で遮断します。
- 下流マイクロサービスが返却した `LogicResult` ペイロードや gRPC ステータスコードを破壊せず、`grpcErrors.ts` により透過的に呼び出し元へ伝播させます。

### 3. ロギングインターセプターとヘルスチェック

- `loggingInterceptor.ts` により全 Unary リクエストの開始・完了・所要時間・gRPC コードを構造化ログへ記録し、`grpc-health-check` による標準ヘルスチェックを提供します。

---

## アーキテクチャ

```mermaid
flowchart TD
    Clients["Discord Receivers\n(discord-operation-receiver)"] -->|"gRPC (:50051)"| Interceptor["loggingInterceptor"]

    Interceptor --> UH["UtilityHandler"]
    Interceptor --> IH["IdentityHandler"]
    Interceptor --> AH["AuthHandler"]
    Interceptor --> FH["FeatureHandler (x-api-key 検証)"]

    UH --> UC["UtilityServiceClient"] -->|"utility.proto (:50052)"| US["utility-service"]
    IH --> IC["IdentityServiceClient"] -->|"identity.proto (:50053)"| IS["identity-service"]
    AH --> AC["AuthServiceClient"] -->|"auth.proto (:50054)"| AS["auth-service"]
    FH --> FC["FeatureServiceClient"] -->|"feature.proto (:50055)"| FS["feature-service"]
```

### レイヤー構成

| レイヤー           | 責務                                                                                                                  | 主要ファイル                                                                                                  |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| **server**         | `@mtg-card-stock/service-shared/grpc` の `BaseGrpcServer` を継承し、全サービスハンドラ登録・ヘルスチェック・起動を管理 | `GrpcServer.ts`                                                                                               |
| **handler**        | gRPC リクエスト受付、`x-api-key` 認可検証、RPC 中継（純粋 BFF 中継）                                                  | `UtilityHandler.ts`, `IdentityHandler.ts`, `AuthHandler.ts`, `FeatureHandler.ts`                              |
| **client**         | `@mtg-card-stock/service-shared/grpc` の `BaseGrpcClient` を継承した各マイクロサービス向け gRPC クライアント           | `UtilityServiceClient.ts`, `IdentityServiceClient.ts`, `AuthServiceClient.ts`, `FeatureServiceClient.ts`      |
| **infrastructure** | `@mtg-card-stock/core/config` 連携による設定ロード・バリデーション・DI シンボル定義                                    | `ConfigTypes.ts`, `Loaders.ts`, `DIContainerTypes.ts`                                                         |

---

## コンテナアーキテクチャ

内部ネットワーク `mtg-card-stock-network` 上のゲートウェイコンテナ（`mtg-card-stock-backend-api`）としてポート `50051` を公開し、下流の 4 マイクロサービス（`:50052`〜`:50055`）すべての `service_started` を待ってから起動します。ステートレスな `distroless` コンテナとして動作し、データベースやボリュームを直接保持しません。

```mermaid
flowchart LR
    subgraph Build["Multi-stage Image Build (staging / production)"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/main.js +\nproto & deps"| RuntimeImg["Runtime Stage\ngcr.io/distroless/nodejs24-debian13:nonroot\nPort: 50051"]
    end

    subgraph Net["mtg-card-stock-network"]
        DOR["mtg-card-stock-discord-operation-receiver"]

        BA["Container:\nmtg-card-stock-backend-api\n(Port 50051:50051 / Stateless)"]

        US["utility-service (:50052)"]
        IS["identity-service (:50053)"]
        AS["auth-service (:50054)"]
        FS["feature-service (:50055)"]
    end

    RuntimeImg -.-> BA
    DOR -->|"gRPC Unary"| BA

    BA -->|"UTILITY_SERVICE_URL"| US
    BA -->|"IDENTITY_SERVICE_URL"| IS
    BA -->|"AUTH_SERVICE_URL"| AS
    BA -->|"FEATURE_SERVICE_URL"| FS
```

---

## ディレクトリ構造

```text
apps/gateways/backend-api/
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
├── environment/
│   ├── development/Dockerfile
│   ├── staging/Dockerfile
│   ├── production/Dockerfile
│   └── testing/Dockerfile
├── src/
│   ├── main.ts
│   ├── di.config.ts
│   ├── config/
│   │   └── config.json
│   ├── infrastructure/
│   │   └── config/
│   │       ├── ConfigTypes.ts
│   │       ├── DIContainerTypes.ts
│   │       └── Loaders.ts
│   ├── server/
│   │   └── implement/
│   │       └── GrpcServer.ts
│   ├── handler/
│   │   ├── implement/
│   │   └── interfaces/
│   └── client/
│       ├── implement/
│       └── interfaces/
└── tests/
```

---

## 環境変数

| 変数名                                 | 必須 | デフォルト               | 説明                                                                         |
| :------------------------------------- | :--: | :----------------------- | :--------------------------------------------------------------------------- |
| `CONFIG_PROVIDER`                      |  —   | `env`                    | 設定取得元（`env` \| `secret-manager`）                                      |
| `GRPC_PORT`                            |  —   | `50051`                  | gRPC リスニングポート                                                        |
| `LOG_LEVEL`                            |  —   | `info`                   | Pino ログレベル（`trace`〜`fatal`）                                          |
| `USE_TLS`                              |  —   | `false`                  | 下流サービスとの gRPC 通信に TLS を使用するか                                |
| `ADMIN_API_KEY`                        |  ✅  | —                        | `SetFeatureToggle` 等の管理操作認可キー                                      |
| `SERVICE_BASE_HOST`                    |  —   | `""`                     | 下流サービス URL のホスト部を一括置換（ローカル単体起動時は `localhost` 等） |
| `UTILITY_SERVICE_URL`                  |  —   | `utility-service:50052`  | `utility-service` 接続先                                                     |
| `IDENTITY_SERVICE_URL`                 |  —   | `identity-service:50053` | `identity-service` 接続先                                                    |
| `AUTH_SERVICE_URL`                     |  —   | `auth-service:50054`     | `auth-service` 接続先                                                        |
| `FEATURE_SERVICE_URL`                  |  —   | `feature-service:50055`  | `feature-service` 接続先                                                     |
| `GCP_PROJECT_ID` / `GCP_SECRET_PREFIX` |  —   | —                        | `CONFIG_PROVIDER=secret-manager` 時の GCP 設定                               |

---

## コマンド

```bash
# 開発起動 (vite-node watch)
pnpm --filter @mtg-card-stock/backend-api dev

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/backend-api build

# 型チェック / 単体テスト
pnpm --filter @mtg-card-stock/backend-api typecheck
pnpm --filter @mtg-card-stock/backend-api test
```
