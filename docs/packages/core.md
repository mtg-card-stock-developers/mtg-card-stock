# @mtg-card-stock/core

全 Gateway・Migrator・Service パッケージから参照される**ドメイン共通基盤パッケージ**です。設定・シークレットプロバイダ、Value Object / DTO、RBAC 定数マスタ、共通ドメイン例外、および OpenTelemetry トレーシング初期化を提供します。

---

## 概要

| 項目         | 内容                                         |
| :----------- | :------------------------------------------- |
| パッケージ名 | `@mtg-card-stock/core`                        |
| ディレクトリ | `packages/core`                              |
| パッケージ層 | Shared Package (Core Domain & Cross-Cutting) |
| 言語 / 形式  | TypeScript (ESM, ソース直接エクスポート)     |

---

## 提供モジュール・サブパスエクスポート

| サブパス                                 | 主要エクスポート                                                                                                                                                      | 役割                                                                                                                  |
| :--------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| `@mtg-card-stock/core/config`             | `getConfig`, `getConfigOrDefault`, `resolveServerConfig`, `resolveDatabaseConfig`, `buildGrpcServerStartDto`                                                          | `CONFIG_PROVIDER`（`env` / `secret-manager`）に応じ、環境変数または GCP Secret Manager から透過的に設定値を取得・検証 |
| `@mtg-card-stock/core/entities/vo`        | `CommandCategoryType`, `CommandType`, `ServiceType`, `Primitive<T>`, 各種 ID / Name Value Object                                                                      | 不変バリューオブジェクトとカテゴリ・コマンド種別定義                                                                  |
| `@mtg-card-stock/core/entities/dto`       | `BotCredentials`, `BotFeatureDto`, `CommunityDto`, `RoleDto`, `CustomRoleDto`, `WaiwaiResultDto` 等                                                                    | サービス境界・レイヤー境界を越えてやり取りされる型安全なデータ転送オブジェクト                                        |
| `@mtg-card-stock/core/entities/constants` | `CommandsConst`, `PredefinedRolesConst`, `PredefinedRolesCommandsConst`, `BotFeaturesConst`, `getFeatureNameByCategory`                                               | `migrate-runner` の初期シードおよび認可・機能フラグ層が共有するマスタ定数                                             |
| `@mtg-card-stock/core/errors`             | `AppError`, `ValidationError`, `NotFoundError`, `AlreadyExistsError`, `PermissionDeniedError`, `ExternalServiceError`, `RepositoryError`, `LogicResult` (`ok`/`fail`) | ドメイン例外と永続化例外を分離した共通エラー階層・結果型・エラー理由コード                                            |
| `@mtg-card-stock/core/tracing`            | OpenTelemetry SDK 初期化                                                                                                                                              | Node.js 自動計装・gRPC トレース伝播のブートストラップ                                                                 |

---

## コンテナ組み込み・依存関係アーキテクチャ

独立したコンテナとしては起動せず、各 Gateway・Migrator・Service コンテナのビルド時に Vite SSR によって `dist/` へインラインバンドルされます（開発環境では `/app/packages/core` へバインドマウントしつつ、匿名ボリューム `/app/packages/core/node_modules` でコンテナ内依存を保護します）。

```mermaid
flowchart TD
    Core["@mtg-card-stock/core\n(config / vo / dto / constants / errors / tracing)"]

    Contracts["@mtg-card-stock/contracts"]
    Shared["@mtg-card-stock/discord-shared"]
    Gateways["Gateway Containers\n(discord-operation-receiver / backend-api)"]
    Migrator["Migrator Job Containers\n(migrate-runner-*)"]
    Services["Microservice Containers\n(utility / identity / auth / feature)"]

    Core --> Contracts
    Core --> Shared
    Core --> Gateways
    Core --> Migrator
    Core --> Services
```

---

## ディレクトリ構造

```text
packages/core/
├── package.json
├── config/                  # 環境変数 / GCP Secret Manager プロバイダ
├── entities/
│   ├── constants/           # RBAC・コマンド・機能フラグの初期マスタ定数
│   ├── dto/                 # サービス横断 DTO
│   ├── errors/              # AppError 階層・ErrorCode・LogicErrorReason
│   ├── utility/             # 汎用設定ローダ補助
│   └── vo/                  # Value Object 群
└── tracing/
    └── init.ts              # OpenTelemetry トレーシング初期化
```
