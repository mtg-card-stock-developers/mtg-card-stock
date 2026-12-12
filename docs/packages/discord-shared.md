# @mtg-card-stock/discord-shared

複数の Discord Gateway Bot（`discord-operation-receiver` および今後増設される機能別 Bot）が共通利用する **gRPC クライアント・認可チェック・Presenter 基盤パッケージ** です。

---

## 概要

| 項目         | 内容                                                                                          |
| :----------- | :-------------------------------------------------------------------------------------------- |
| パッケージ名 | `@mtg-card-stock/discord-shared`                                                               |
| ディレクトリ | `packages/discord-shared`                                                                     |
| パッケージ層 | Shared Package (Discord Gateway Shared Infrastructure)                                        |
| 主な依存     | `@mtg-card-stock/core`, `@mtg-card-stock/contracts`, `discord.js`, `@grpc/grpc-js`, `inversify` |
| テスト       | Vitest                                                                                        |

---

## 主要コンポーネント

### 1. `BackendApiClient`（`src/infrastructure/`）

- `backend-api (:50051)` に対する全 gRPC クライアント呼び出し（`utility`, `identity`, `auth`, `feature`）を一元提供します。
- **エラー復元**: `LogicResult` のエラーステータスから `ValidationError` / `NotFoundError` / `PermissionDeniedError` 等のドメイン例外インスタンスを自動復元します。

### 2. `checkCommandPermission`（`src/utils/`）

- スラッシュコマンドおよび Modal Submit の双方（`CommandOrModalInteraction`）に対応した横断認可ユーティリティです。
- 以下の順序で判定を行います:
  1. **Feature Toggle 判定**: コマンドカテゴリに対応する機能（`utility` / `role` 等）が対象 Guild で有効でなければ、サーバーオーナーであっても `FEATURE_DISABLED` として拒否。
  2. **サーバーオーナー特例**: Guild オーナーであれば無条件許可。
  3. **2 段階 RBAC 判定**: 実行ユーザー ID と保持 Discord ロール ID 群を内部 `role_id` に解決し、`CustomRole` → `PredefinedRole` の順で実行許可を照会。

### 3. `CommandPresenter` ＆ `splitCodeBlockMessages`（`src/presenter/`）

- `deferred` / `replied` 状態に応じて `reply()` と `editReply()` を安全に切り替える標準 Presenter を提供します。
- `splitCodeBlockMessages`: Discord の 1 メッセージ 2,000 文字制限に対し、コードブロック（` ``` `）を壊さず行単位で安全に分割する純粋関数を提供します。

---

## コンテナ組み込み・共有アーキテクチャ

各 Discord Bot コンテナ（`mtg-card-stock-discord-operation-receiver` 等）のビルド時に Vite SSR でバンドルされ、同一の gRPC クライアント・認可ロジックを複数 Bot コンテナ間で重複なく共有します。開発環境では `/app/packages/discord-shared/node_modules` を匿名ボリュームで保護しつつホットリロードに対応しています。

```mermaid
flowchart LR
    subgraph SharedPkg["@mtg-card-stock/discord-shared"]
        Client["BackendApiClient\n(gRPC Unary Client)"]
        Perm["checkCommandPermission\n(Feature Toggle + RBAC)"]
        Pres["CommandPresenter &\nsplitCodeBlockMessages"]
    end

    DOR["Container:\nmtg-card-stock-discord-operation-receiver"]
    BA["Container:\nmtg-card-stock-backend-api (:50051)"]

    SharedPkg -->|"Bundled / Mounted"| DOR
    DOR -->|"gRPC (:50051)"| BA
```

---

## ディレクトリ構造

```text
packages/discord-shared/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── index.ts
│   ├── DITypes.ts                  # SHARED_DI_TYPES シンボル定義
│   ├── config/
│   │   └── index.ts                # GrpcConfig / DiscordConfig / Bootstrap ヘルパー
│   ├── router/
│   │   ├── implement/              # BotClient, CommandRegister, SlashCommandRouter
│   │   ├── interfaces/             # IBotClient, ICommandRegister, ISlashCommandRouter, ISlashCommandHandler, IEventHandler
│   │   └── index.ts
│   ├── infrastructure/
│   │   ├── implement/              # BackendApiClient
│   │   ├── interfaces/             # IBackendApiClient
│   │   └── index.ts
│   ├── presenter/
│   │   ├── implement/              # CommandPresenter
│   │   ├── interfaces/             # ICommandPresenter
│   │   ├── splitCodeBlockMessages.ts
│   │   └── index.ts
│   └── utils/
│       ├── implement/              # CommandPermissionGuard, ResultMessageFormatter
│       ├── interfaces/             # ICommandPermissionGuard, IResultMessageFormatter
│       └── index.ts
└── tests/
```

---

## コマンド

```bash
# 型チェック / 単体テスト
pnpm --filter @mtg-card-stock/discord-shared typecheck
pnpm --filter @mtg-card-stock/discord-shared test
```
