# backend-api

mtg-card-stock システム内の gRPC API ゲートウェイ。
最新のアーキテクチャ詳細は [docs/gateways/backend-api.md](../../../docs/gateways/backend-api.md) を参照してください。

---

## 概要

| 項目         | 内容                         |
| ------------ | ---------------------------- |
| パッケージ名 | `@mtg-card-stock/backend-api` |
| パッケージ層 | Gateway                      |
| プロトコル   | gRPC (backend.proto)         |
| 言語         | TypeScript (ESM)             |
| DI           | Inversify                    |
| ロガー       | Pino                         |
| ビルド       | Vite (esbuild)               |
| テスト       | Vitest                       |

---

## 機能と実装詳細

### 🚀 主な機能

- **gRPC プロキシルーティング:** 外部(Discord Bot 等)から直接バックエンドへアクセスさせず、Gatewayが一度受け付けて各バックエンド (`utility`, `auth`, `feature`, `identity`) へリクエストを中継するリバースプロキシ機能。
- **認可機構・保護:** `SetFeatureToggle` をはじめとする一部の管理用 API 呼び出しに対して、`x-api-key` メタデータによる認可制御を行い、エンドポイントを保護。

### 🛠 実装のハイライト

- **Handler / Client による 2 層構造:** `AuthHandler`, `FeatureHandler`, `IdentityHandler`, `UtilityHandler` の各ハンドラが gRPC リクエストを受け取り、それぞれ対応する gRPC Client にロジック処理を委譲。
- **透過的なエラーバウンダリとロギング:** gRPC インターセプター (`loggingInterceptor.ts`) による全体的なリクエスト/レスポンスロギングや、上流のエラーコードを破壊せずに伝播させる `grpcErrors.ts` のエラーマッピング処理。

---

## 外部向け API 契約 (BFF)

`backend-api` は外部クライアント (`discord-operation-receiver` 等) に対する BFF (Backend For Frontend) として機能します。
外部クライアントとのエンドポイント通信仕様は `@mtg-card-stock/contracts/proto/backend.proto` (`BackendService`) として文書化されています。
現在は実装として各バックエンドサービスの proto 定義を直接プロキシしていますが、API 境界の明確化のため、ドキュメントとしても `backend.proto` を境界とみなします。

---

## アーキテクチャ

```mermaid
graph TD
    ExternalClient[External gRPC Client] -->|RPC 呼び出し| Interceptor[loggingInterceptor]
    Interceptor --> UtilityHandler[UtilityHandler]
    Interceptor --> FeatureHandler[FeatureHandler]
    UtilityHandler -->|toGrpcError| GrpcErrors[grpcErrors.ts]
    FeatureHandler -->|toGrpcError| GrpcErrors
    UtilityHandler -->|gRPC 呼び出し| UtilityClient[UtilityServiceClient]
    FeatureHandler -->|gRPC 呼び出し| FeatureClient[FeatureServiceClient]
    UtilityClient -->|gRPC| UtilityService[utility-service]
    FeatureClient -->|gRPC| FeatureService[feature-service]
    AuthClient[AuthServiceClient] -->|gRPC| AuthService[auth-service]
    IdentityClient[IdentityServiceClient] -->|gRPC| IdentityService[identity-service]
    Server[GrpcServer] -->|サービス登録| UtilityHandler
    Server -->|サービス登録| FeatureHandler
    Server -->|ヘルスチェック| Health[grpc-health-check]
    DI[di.config.ts] -->|コンテナ構築| Server
    DI --> UtilityHandler
    DI --> FeatureHandler
    DI --> UtilityClient
    DI --> FeatureClient
    DI --> AuthClient
    DI --> IdentityClient
    DI --> Interceptor
    Config[server.config.ts] -->|設定ロード| DI
    Proto[loadXxxProto.ts] -->|proto 定義| Server
    Proto -->|proto 定義| UtilityClient
    Proto -->|proto 定義| FeatureClient
    Proto -->|proto 定義| AuthClient
    Proto -->|proto 定義| IdentityClient
```

### レイヤー構成

| レイヤー           | 責務                                                                | 主要ファイル                                                                                             |
| ------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **server**         | gRPC サーバーの起動・停止、ヘルスチェック、ロギングインターセプター | `GrpcServer.ts`, `loggingInterceptor.ts`                                                                 |
| **handler**        | gRPC リクエストの受付、エラー透過/ラップ                            | `UtilityHandler.ts`, `FeatureHandler.ts`, `grpcErrors.ts`                                                |
| **client**         | バックエンドマイクロサービスへの gRPC 呼び出し                      | `UtilityServiceClient.ts`, `AuthServiceClient.ts`, `FeatureServiceClient.ts`, `IdentityServiceClient.ts` |
| **proto**          | proto ファイルのロードとサービス定義の取得                          | `loadUtilityProto.ts`, `loadAuthProto.ts`, `loadFeatureProto.ts`, `loadIdentityProto.ts`                 |
| **infrastructure** | 環境変数/JSON ファイルからの設定ロードとバリデーション              | `ConfigTypes.ts`, `Loaders.ts`                                                                           |

---

## ディレクトリ構造

```
backend-api/
├── .env.example              # 環境変数テンプレート
├── package.json              # パッケージ定義・スクリプト
├── tsconfig.json             # TypeScript 設定 (ESM)
├── vite.config.ts            # Vite(esbuild)/Vitest 設定
├── environment/              # 環境別 Dockerfile
│   ├── development/Dockerfile
│   ├── staging/Dockerfile
│   ├── production/Dockerfile
│   └── testing/Dockerfile
├── src/
│   ├── main.ts               # エントリポイント (Graceful Shutdown 対応)
│   ├── DITypes.ts            # DI シンボル定義
│   ├── di.config.ts          # DI コンテナ構成 (async)
│   ├── config/               
│   ├── infrastructure/       
│   ├── handler/              # gRPC ハンドラ層
│   │   ├── grpcErrors.ts     # エラー → gRPC ステータス変換 (Gateway 透過型)
│   │   ├── grpcTypes.ts      
│   │   ├── grpcWrapper.ts    
│   │   ├── implement/        
│   │   └── interfaces/       
│   ├── client/               # gRPC クライアント層
│   │   ├── implement/        
│   │   └── interfaces/       
│   ├── proto/                # proto ローダー
│   │   └── ...
│   └── server/               # gRPC サーバー層
│       ├── implement/        
│       └── interfaces/       
└── tests/                    # ユニットテスト (Vitest)
    ├── setup.ts              
    ├── testHelpers.ts        
    └── ...
```

---

## 環境変数

すべての設定値は `@mtg-card-stock/core/config` の `getConfigOrDefault` 経由で取得されるため、`CONFIG_PROVIDER` の設定に応じて環境変数または Secret Manager から統一的に読み込まれる。

| 変数名                 | 必須 | デフォルト               | 説明                                                                                                                       |
| ---------------------- | ---- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `CONFIG_PROVIDER`      | No   | `env`                    | 設定の取得元 (`env` \| `secret-manager`)                                                                                   |
| `GRPC_PORT`            | No   | `50051`                  | gRPC サーバーのリスニングポート                                                                                            |
| `LOG_LEVEL`            | No   | `info`                   | ログレベル (`trace`\|`debug`\|`info`\|`warn`\|`error`\|`fatal`)                                                            |
| `SERVICE_BASE_HOST`    | No   | `""`                     | **全サービス URL のホスト部を一括変更**。ローカル開発時は `localhost` を設定。未設定時はコンテナ名ベースのデフォルトを使用 |
| `UTILITY_SERVICE_URL`  | No   | `utility-service:50052`  | utility-service の gRPC エンドポイント                                                                                     |
| `AUTH_SERVICE_URL`     | No   | `auth-service:50054`     | auth-service の gRPC エンドポイント                                                                                        |
| `FEATURE_SERVICE_URL`  | No   | `feature-service:50055`  | feature-service の gRPC エンドポイント                                                                                     |
| `IDENTITY_SERVICE_URL` | No   | `identity-service:50053` | identity-service の gRPC エンドポイント                                                                                    |
| `USE_TLS`              | No   | `false`                  | 各種サービスとの通信に TLS を使用するかどうか                                                                              |
| `ADMIN_API_KEY`        | No   | —                        | `SetFeatureToggle` 呼び出しに必要な管理用 API キー                                                                         |
| `GCP_PROJECT_ID`       | No   | —                        | GCP プロジェクト ID (Secret Manager 使用時)                                                                                |
| `GCP_SECRET_PREFIX`    | No   | —                        | Secret Manager キーのプレフィックス                                                                                        |

---

## コマンド

```bash
# 環境変数ファイルの作成
cp .env.example .env

# 依存関係のインストール (monorepo ルートから)
pnpm install

# 開発サーバー起動 (vite-node)
pnpm run dev

# ビルド (Vite esbuild SSR)
pnpm run build

# 本番起動
pnpm run start

# テスト実行 (Vitest)
pnpm run test
```
