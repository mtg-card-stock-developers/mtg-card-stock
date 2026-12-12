# discord-operation-receiver

Discord サーバー（Guild）のデータ同期（Guild / Channel / Role / Member / Message）および運用管理系スラッシュコマンド（`/feature-toggle`, `/role-*`, `/waiwai`）を専任する Gateway Bot アプリケーションです。

---

## 概要

| 項目              | 内容                                                              |
| :---------------- | :---------------------------------------------------------------- |
| パッケージ名      | `@mtg-card-stock/discord-operation-receiver`                       |
| ディレクトリ      | `apps/gateways/discord-operation-receiver`                        |
| パッケージ層      | Gateway (Discord Bot)                                             |
| 通信方式          | Discord Gateway WebSocket / REST API → `backend-api` (gRPC Unary) |
| 必要な Intents    | `Guilds`, `GuildMessages`, `GuildMembers` (Privileged)            |
| 共通基盤          | `@mtg-card-stock/discord-shared`                                   |
| 言語 / ランタイム | TypeScript (ESM) / Node.js 24                                     |
| DI / ロガー       | Inversify / Pino                                                  |
| ビルド / テスト   | Vite (esbuild SSR) / Vitest                                       |

---

## 機能と設計ハイライト

### 1. Discord リソース同期の一元管理（Single Writer 原則）

- マルチ Bot 構成において同一 Discord サーバーに複数の Bot が参加していても、`identity-service` / `auth-service` への Guild・Channel・Role・Member 同期は本 `discord-operation-receiver` のみが担当します。
- 起動時（`ReadyEventHandler`）に既存参加サーバーとの差分を一括突合・同期（`GuildSyncService`）し、稼働中は各種イベントハンドラでリアルタイムに作成・論理削除を反映します。

### 2. サーバー単位の Feature Toggle ＆ RBAC 管理 UI

- `/feature-toggle`: `feature-service` のマスタ（`utility` / `role`）を参照し、`x-api-key` 付き管理 RPC でサーバーごとの機能有効・無効を切り替えます。切り替え完了後、有効化された機能に応じたギルドコマンドの動的再登録も行います。
- `/role-create` / `/role-delete` / `/role-perm` / `/role-bind` / `/role-sysbind`: Discord ロールと内部ロール（`PredefinedRole` / `CustomRole`）の紐付けおよびコマンド単位の実行可否を制御します。

### 3. `@mtg-card-stock/discord-shared` による共通基盤の共有

- `BackendApiClient`、`checkCommandPermission`、`CommandPresenter` の実体は `@mtg-card-stock/discord-shared` に集約し、本パッケージ内のラッパークラスやシンボルから透過的に DI 注入します。

---

## アーキテクチャ

```mermaid
flowchart TD
    DiscordGW["Discord Gateway / Interaction"] --> BotClient["BotClient (Router)"]
    BotClient -->|"Slash Command"| CmdRouter["SlashCommandRouter"]
    BotClient -->|"Gateway Events"| EvtHandlers["Event Handlers (Ready / Guild / Channel / Role / Member / Message)"]

    CmdRouter --> CmdHandlers["Command Handlers\n(FeatureToggle / Role* / Waiwai)"]
    CmdHandlers -->|"CommandPermissionGuard"| PermCheck["@mtg-card-stock/discord-shared"]
    EvtHandlers --> GuildSyncSvc["GuildSyncService"]

    CmdHandlers --> Presenter["CommandPresenter (@mtg-card-stock/discord-shared)"]
    CmdHandlers --> ApiClient["BackendApiClient (@mtg-card-stock/discord-shared)"]
    GuildSyncSvc --> ApiClient

    ApiClient -->|"gRPC (:50051)"| BackendApi["backend-api"]
```

### レイヤー構成

| レイヤー             | 責務                                                                                                      | 主要ファイル                                                                                                                                                                                                                                                                                                      |
| :------------------- | :-------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **router**           | `@mtg-card-stock/discord-shared/router` の `BotClient`, `CommandRegister`, `SlashCommandRouter` を DI 利用 | `@mtg-card-stock/discord-shared/router`                                                                                                                                                                                                                                                                            |
| **handler/commands** | 管理系・疎通確認スラッシュコマンドの受付、認可チェック、結果整形                                          | `FeatureToggleHandler.ts`, `RoleCreateHandler.ts`, `RoleDeleteHandler.ts`, `RolePermHandler.ts`, `RoleBindHandler.ts`, `RoleSysbindHandler.ts`, `WaiwaiCommandHandler.ts`                                                                                                                                         |
| **handler/events**   | Discord イベント検知による DB 同期トリガー（`@multiInject` 登録）                                         | `ReadyEventHandler.ts`, `GuildCreateEventHandler.ts`, `GuildDeleteEventHandler.ts`, `ChannelCreateEventHandler.ts`, `ChannelDeleteEventHandler.ts`, `RoleCreateEventHandler.ts`, `RoleDeleteEventHandler.ts`, `GuildMemberAddEventHandler.ts`, `GuildMemberRemoveEventHandler.ts`, `MessageDeleteEventHandler.ts` |
| **service**          | 複数 RPC を跨ぐ Guild 同期オーケストレーション                                                            | `GuildSyncService.ts`                                                                                                                                                                                                                                                                                             |
| **presenter**        | `@mtg-card-stock/discord-shared` の `CommandPresenter` を DI 利用                                          | `@mtg-card-stock/discord-shared/presenter`                                                                                                                                                                                                                                                                         |
| **infrastructure**   | 設定ロードおよび `@mtg-card-stock/discord-shared` の `BackendApiClient` 結線                               | `Loaders.ts`, `ConfigTypes.ts`                                                                                                                                                                                                                                                                                    |

### 提供スラッシュコマンド

| コマンド          | カテゴリ (`CommandCategoryType`) | コマンド種別 (`CommandType`) | 説明                                                                                      |
| :---------------- | :------------------------------- | :--------------------------- | :---------------------------------------------------------------------------------------- |
| `/waiwai`         | `Basic (1)`                      | `Waiwai (6)`                 | `utility-service` までの E2E 疎通確認                                                     |
| `/role-create`    | `Role (9)`                       | `RoleCreate (1)`             | カスタムロールの新規作成                                                                  |
| `/role-delete`    | `Role (9)`                       | `RoleDelete (2)`             | カスタムロールの削除                                                                      |
| `/role-perm`      | `Role (9)`                       | `RolePerm (3)`               | カスタムロールへのコマンド実行権限付与・剥奪                                              |
| `/role-bind`      | `Role (9)`                       | `RoleBind (4)`               | Discord ロールとカスタムロールの紐付け・解除                                              |
| `/role-sysbind`   | `Role (9)`                       | `RoleSysbind (5)`            | Discord ロールと定義済みロール（`Administrator` / `Maintainer` / `Member`）の紐付け・解除 |
| `/feature-toggle` | `System (99)`                    | `FeatureToggle (7)`          | サーバーごとの Bot 機能（`utility` / `role` 等）の有効・無効切替                          |

---

## コンテナアーキテクチャ

公開ポートを持たないアウトバウンド専用コンテナ（`mtg-card-stock-discord-operation-receiver`）として動作します。本番・ステージング環境ではマルチステージビルドにより `packages/{core,contracts,discord-shared}` を Vite SSR でバンドルし、シェルを含まない `distroless` イメージ上で稼働します。開発環境ではソースコードのバインドマウントとコンテナ内 `node_modules` 保護用匿名ボリュームを併用し、ホットリロードを実現しています。

```mermaid
flowchart LR
    subgraph Build["Multi-stage Image Build (staging / production)"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/main.js +\nruntime deps"| RuntimeImg["Runtime Stage\ngcr.io/distroless/nodejs24-debian13:nonroot\nCMD: dist/main.js"]
    end

    subgraph DevMode["Development Container"]
        DevImg["node:24-trixie-slim\npnpm dev (vite-node --watch)"]
        BindSrc[("Bind Mounts:\nsrc/ & packages/")] --> DevImg
        AnonVol[("Anonymous Volumes:\n/app/packages/*/node_modules")] --> DevImg
    end

    subgraph Net["mtg-card-stock-network"]
        Container["Container:\nmtg-card-stock-discord-operation-receiver\n(Exposed Ports: None)"]
        BA["Container:\nmtg-card-stock-backend-api (:50051)"]
    end

    Discord["Discord Gateway (WSS) &\nDiscord REST API (HTTPS)"]

    RuntimeImg -.-> Container
    DevImg -.-> Container
    Container <-->|"WSS (Guilds / Messages / Members)\n& HTTPS Slash Command Put"| Discord
    Container -->|"gRPC Unary (:50051)\ndepends_on: service_started"| BA
```

---

## ディレクトリ構造

```text
apps/gateways/discord-operation-receiver/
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
│   ├── DITypes.ts
│   ├── di.config.ts
│   ├── config/
│   │   ├── config.json
│   │   └── discord-commands.json
│   ├── infrastructure/
│   │   ├── config/
│   │   ├── implement/
│   │   └── interfaces/
│   ├── router/
│   │   ├── implement/
│   │   └── interfaces/
│   ├── handler/
│   │   ├── implement/
│   │   │   ├── commands/
│   │   │   ├── events/
│   │   │   └── utils/
│   │   └── interfaces/
│   ├── service/
│   │   ├── implement/
│   │   └── interfaces/
│   └── presenter/
│       ├── implement/
│       └── interfaces/
└── tests/
```

---

## 環境変数

| 変数名                        | 必須 | デフォルト          | 説明                                                                                     |
| :---------------------------- | :--: | :------------------ | :--------------------------------------------------------------------------------------- |
| `DISCORD_OPERATION_BOT_TOKEN` |  ✅  | —                   | 運用管理用 Discord Bot トークン（後方互換として `DISCORD_BOT_TOKEN` フォールバック対応） |
| `DISCORD_OPERATION_CLIENT_ID` |  ✅  | —                   | 運用管理用 Discord Application Client ID（後方互換として `DISCORD_CLIENT_ID` 対応）      |
| `BACKEND_API_URL`             |  —   | `backend-api:50051` | 接続先 `backend-api` の gRPC エンドポイント                                              |
| `ADMIN_API_KEY`               |  ✅  | —                   | `SetFeatureToggle` 等の管理 RPC 用認証キー                                               |
| `GRPC_TIMEOUT_MS`             |  —   | `10000`             | gRPC リクエストタイムアウト（ミリ秒）                                                    |
| `USE_TLS`                     |  —   | `false`             | `backend-api` 通信時の TLS 有効化フラグ                                                  |
| `LOG_LEVEL`                   |  —   | `info`              | Pino ログレベル                                                                          |
| `CONFIG_PROVIDER`             |  —   | `env`               | `env` または `secret-manager`                                                            |

---

## コマンド

```bash
# 開発起動 (vite-node watch)
pnpm --filter @mtg-card-stock/discord-operation-receiver dev

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/discord-operation-receiver build

# 型チェック / 単体テスト
pnpm --filter @mtg-card-stock/discord-operation-receiver typecheck
pnpm --filter @mtg-card-stock/discord-operation-receiver test
```
