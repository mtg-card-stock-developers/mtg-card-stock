# インフラ・バックエンド アーキテクチャ設計書（mtg-card-stock）

本ドキュメントは、Discord コミュニティ向け **マルチ Bot 対応クリーンアーキテクチャ・マイクロサービス共通基盤** の設計書です。

---

## 1. アーキテクチャ全体像

共通プラットフォーム基盤（`backend-api` / `auth-service` / `identity-service` / `feature-service` / `utility-service` / `migrate-runner`）を `@mtg-card-stock/*` ネームスペースのモノレポとして構築し、Discord Gateway 層として **運用管理・データ同期を担う `discord-operation-receiver`** を配置しています。今後追加する機能専用 Bot は `@mtg-card-stock/discord-shared` を介して同一の `backend-api` 基盤へ疎結合に接続できます。

```mermaid
flowchart TD
    Admin(("Server Admin")) -->|"/feature-toggle, /role-*, /waiwai"| DOR["discord-operation-receiver\n(管理・イベント同期 Bot)"]

    DOR -->|"1. Guild/Role/User イベント同期\n2. 管理系 gRPC (Unary)"| BA["backend-api (:50051 BFF Gateway)"]

    subgraph CorePlatform["共通プラットフォーム基盤"]
        BA -->|"gRPC auth.proto"| AS["auth-service (:50054)"]
        BA -->|"gRPC identity.proto"| IS["identity-service (:50053)"]
        BA -->|"gRPC feature.proto"| FS["feature-service (:50055)"]
        BA -->|"gRPC utility.proto"| US["utility-service (:50052)"]
        AS --> DB_Auth[("MySQL: mtg_card_stock_auth")]
        IS --> DB_Id[("MySQL: mtg_card_stock_identity")]
        FS --> DB_Feat[("MySQL: mtg_card_stock_feature")]
    end

    MR["migrate-runner (CLI)"] -->|"DDL / Seed"| DB_Auth
    MR --> DB_Id
    MR --> DB_Feat
```

### マルチ Bot 責務分離・スケール方針

| 項目                         | `discord-operation-receiver`                                                                              | 機能専用 Bot（拡張時）                                             |
| :--------------------------- | :-------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| **パッケージ**               | `@mtg-card-stock/discord-operation-receiver`                                                              | `@mtg-card-stock/discord-<domain>-receiver`                        |
| **認証環境変数**             | `DISCORD_OPERATION_BOT_TOKEN`<br>`DISCORD_OPERATION_CLIENT_ID`                                            | 機能別 Bot ごとの独立した Token / Client ID                        |
| **提供コマンド**             | `/feature-toggle`, `/role-create`, `/role-delete`, `/role-perm`, `/role-bind`, `/role-sysbind`, `/waiwai` | 各ドメイン固有のスラッシュコマンド                                 |
| **Guild / Role / User 同期** | **唯一担当する**（全 10 種イベントハンドラ保持）                                                          | **担当しない**（同一サーバー同居時の DB 競合を防止）               |
| **Gateway Intents**          | `Guilds`, `GuildMessages`, `GuildMembers` (Privileged)                                                    | 原則 `Guilds` のみ（`interaction.member.roles` により特権不要）    |

- **Bot 間トークン非共有の疎結合連携**: 管理用 Bot と機能用 Bot は互いの Discord Token を一切保持しない。管理用 Bot の `/feature-toggle` や `/role-perm` で変更された状態は MySQL（`mtg_card_stock_feature` / `mtg_card_stock_auth`）へ即時反映され、各 Bot がコマンド実行時に `backend-api` 経由でリアルタイム照会して認可判定を行う。
- **Gateway 共通パッケージ化**: 新規機能別 Bot を水平追加しやすくするため、`BackendApiClient`・`checkCommandPermission`・メッセージ分割 `CommandPresenter` 等の共通処理を `@mtg-card-stock/discord-shared` に集約している。

---

## 2. コンポーネント別アーキテクチャドキュメント一覧

### Gateways（`docs/gateways/`）

- [discord-operation-receiver アーキテクチャ](./gateways/discord-operation-receiver.md) — Discord イベント同期 ＆ 管理系スラッシュコマンド Gateway
- [backend-api アーキテクチャ](./gateways/backend-api.md) — BFF gRPC リバースプロキシ (`:50051`)

### Migrators（`docs/migraters/`）

- [migrate-runner アーキテクチャ](./migraters/migrate-runner.md) — `--target` 論理 DB 別スキーママイグレーション・シード・データ補正 CLI

### Services（`docs/services/`）

- [utility-service アーキテクチャ](./services/utility-service.md) — 疎通確認ユーティリティサービス (`:50052`)
- [identity-service アーキテクチャ](./services/identity-service.md) — Discord リソース ID マッピング・一括同期サービス (`:50053`)
- [auth-service アーキテクチャ](./services/auth-service.md) — Predefined / Custom ロール RBAC 認可サービス (`:50054`)
- [feature-service アーキテクチャ](./services/feature-service.md) — サーバー別 Feature Toggle 管理サービス (`:50055`)

### Shared Packages（`docs/packages/`）

- [core パッケージ設計](./packages/core.md) — 設定プロバイダ、VO/DTO、ドメインエラー、`LogicResult`、OpenTelemetry 初期化
- [contracts パッケージ設計](./packages/contracts.md) — Protocol Buffers 契約定義群・汎用 Proto ローダ・多言語メッセージ辞書
- [service-shared パッケージ設計](./packages/service-shared.md) — BFF ＆ マイクロサービス横断の gRPC Server/Client・Drizzle トランザクション・`BaseLogic` 基盤
- [discord-shared パッケージ設計](./packages/discord-shared.md) — Discord Bot 横断の Router・gRPC クライアント・RBAC 検証・Presenter 基盤

---

## 3. 技術スタック

| カテゴリ                  | 採用技術                                | 選定理由・役割                                                                   |
| :------------------------ | :-------------------------------------- | :------------------------------------------------------------------------------- |
| **言語 / ランタイム**     | TypeScript (ESM) / Node.js 24           | 型定義・共有パッケージ（`@mtg-card-stock/*`）を全サービスで一元化                |
| **モノレポ / ビルド**     | `pnpm workspace` + `Vite` (esbuild SSR) | `core` / `contracts` / `discord-shared` をバンドル化し本番イメージを軽量化       |
| **品質 / テスト**         | `Biome` / `Vitest` (+ `Testcontainers`) | フォーマッタ・Linter・単体／結合テスト基盤を統一                                 |
| **サービス間通信**        | gRPC (`@grpc/grpc-js`, `buf`)           | `packages/contracts/proto` によるスキーマ駆動通信 + `grpc-health-check`          |
| **DI / ロギング / 監視**  | `Inversify` / `Pino` / `OpenTelemetry`  | TraceID 付き構造化ログ・Interface/Implement 分離による高いテスタビリティ         |
| **DB / マイグレーション** | MySQL 8.4 LTS + `Drizzle ORM`           | `AsyncLocalStorage` 透過トランザクション + `migrate-runner` による論理 DB 別管理 |
| **設定・シークレット**    | `@mtg-card-stock/core/config`           | `CONFIG_PROVIDER` によりローカル `.env` と **GCP Secret Manager** を透過切替     |

---

## 4. 横断アーキテクチャ原則

### 4.1 Discord Bot Gateways（4 層構成）

`Router → Handler → (Service) → Presenter → Infrastructure` 構造を採用し、共通基盤を `@mtg-card-stock/discord-shared` から注入する。

- **Router 層**: `BotClient`, `CommandRegister`, `SlashCommandRouter` によりスラッシュコマンドおよび Modal Submit の登録・ルーティングを管理。
- **Handler 層**: インタラクション検証、`checkCommandPermission` による Feature Toggle・RBAC 検証、ユースケース実行を担当。
- **Presenter 層**: エフェメラル応答、2,000 文字コードブロック分割連投を担当。

### 4.2 `backend-api`（2 層 BFF Gateway `:50051`）

- `Handler → ServiceClient` のリバースプロキシ構成。外部の Discord Bot から内部マイクロサービスへの直接通信を遮断し、`x-api-key` メタデータ検証、ロギングインターセプター、RPC の透過中継を担う。

### 4.3 Backend Microservices（4 層クリーンアーキテクチャ `:50052`〜`:50055`）

全マイクロサービスで `Server → Handler → Logic → Repository` 構造と `interfaces/`・`implement/` の Inversify DI 分離を徹底する。

- **透過的トランザクション**: DB を持つサービス（`auth`, `identity`, `feature`）では `BaseLogic` と `AsyncLocalStorage` により、引数バケツリレーなしで複数 Repository 操作を単一トランザクションに束ねる。
- **論理データベース分離**: 単一 MySQL インスタンス上でサービスごとに論理 DB（`mtg_card_stock_{auth,identity,feature}`）を完全分離し、サービス間のテーブル直接参照を禁止する。

---

## 5. コンテナ・インフラ構成（Docker / 環境分離）

各サービスが `environment/{development,staging,production,testing}/Dockerfile` を持ち、単一ブリッジネットワーク `mtg-card-stock-network` 上で全 10 コンテナ（常駐 7 コンテナ ＋ マイグレーションワンショット 3 コンテナ）が連携して起動する。

```mermaid
flowchart TD
    subgraph External["External Services"]
        DiscordAPI["Discord Gateway / REST API"]
    end

    subgraph ComposeNet["Docker Network: mtg-card-stock-network"]
        subgraph BotContainers["Discord Bot Gateway Containers"]
            DOR["mtg-card-stock-discord-operation-receiver\n(Distroless Node 24)"]
        end

        BA["mtg-card-stock-backend-api\n(:50051 / Distroless Node 24)"]

        subgraph SvcContainers["Microservice Containers"]
            US["mtg-card-stock-utility-service\n(:50052 / Distroless)"]
            IS["mtg-card-stock-identity-service\n(:50053 / Distroless)"]
            AS["mtg-card-stock-auth-service\n(:50054 / Distroless)"]
            FS["mtg-card-stock-feature-service\n(:50055 / Distroless)"]
        end

        subgraph MigContainers["One-shot Migration Containers (restart: no)"]
            MRA["migrate-runner-auth"]
            MRI["migrate-runner-identity"]
            MRF["migrate-runner-feature"]
        end

        MySQL["mtg-card-stock-database\n(MySQL 8.4 LTS / :3306)"]
    end

    VolDB[("Volume:\nmtg_card_stock_mysql_data")]

    DOR <-->|"WSS / HTTPS"| DiscordAPI
    DOR -->|"gRPC :50051"| BA

    BA -->|"gRPC :50052"| US
    BA -->|"gRPC :50053"| IS
    BA -->|"gRPC :50054"| AS
    BA -->|"gRPC :50055"| FS

    IS -.->|"wait completed"| MRI
    AS -.->|"wait completed"| MRA
    FS -.->|"wait completed"| MRF

    MRI -->|"DDL"| MySQL
    MRA -->|"DDL / Seed"| MySQL
    MRF -->|"DDL / Seed"| MySQL

    IS -->|"TCP :3306"| MySQL
    AS -->|"TCP :3306"| MySQL
    FS -->|"TCP :3306"| MySQL

    MySQL --- VolDB
```

| コンポーネント                        | 本番（staging / production）ベースイメージ    | 備考                                                   |
| :------------------------------------ | :-------------------------------------------- | :----------------------------------------------------- |
| `discord-operation-receiver`          | `gcr.io/distroless/nodejs24-debian13:nonroot` | 非シェル・最小攻撃面の軽量ランタイム                   |
| `backend-api`                         | `gcr.io/distroless/nodejs24-debian13:nonroot` | 同上（`:50051` BFF）                                   |
| `utility / identity / auth / feature` | `gcr.io/distroless/nodejs24-debian13:nonroot` | 同上（`:50052`〜`:50055`）                             |
| `migrate-runner`                      | `gcr.io/distroless/nodejs24-debian13:nonroot` | `--target {auth,identity,feature}` 指定のワンショット Job |
