# @mtg-card-stock/contracts

Gateway（`discord-*-receiver`, `backend-api`）とバックエンドマイクロサービス間の **gRPC スキーマ契約（Protocol Buffers）** および **多言語メッセージ辞書** を一元管理する共有パッケージです。

---

## 概要

| 項目                  | 内容                                           |
| :-------------------- | :--------------------------------------------- |
| パッケージ名          | `@mtg-card-stock/contracts`                     |
| ディレクトリ          | `packages/contracts`                           |
| パッケージ層          | Shared Package (API Contracts & i18n Messages) |
| スキーマ検証 / テスト | `@grpc/proto-loader`, `buf`, Vitest            |

---

## Proto 契約一覧（`packages/contracts/proto/`）

| ファイル         | Proto パッケージ         | サービス名        | 主な用途                                                                                           |
| :--------------- | :----------------------- | :---------------- | :------------------------------------------------------------------------------------------------- |
| `common.proto`   | `mtg_card_stock.common`   | —                 | 共通エンベロープ `GrpcRequest` / `GrpcResponse`                                                    |
| `utility.proto`  | `mtg_card_stock.utility`  | `UtilityService`  | 疎通確認 `Waiwai` (Unary)                                                                          |
| `identity.proto` | `mtg_card_stock.identity` | `IdentityService` | Community / Channel / Role / User / Message 同期 RPC 群 (Unary)                                    |
| `auth.proto`     | `mtg_card_stock.auth`     | `AuthService`     | PredefinedRole / CustomRole 権限チェック・ロール紐付け RPC 群 (Unary)                              |
| `feature.proto`  | `mtg_card_stock.feature`  | `FeatureService`  | `GetEnabledFeatures`, `SetFeatureToggle`, `GetAllBotFeatures` (Unary)                              |
| `backend.proto`  | `mtg_card_stock.backend`  | `BackendService`  | BFF 境界ドキュメント用統合インターフェース定義                                                     |

---

## サブパスエクスポート

| サブパス                                  | 内容                                                                                                     |
| :---------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| `@mtg-card-stock/contracts/paths`          | `PROTO_DIR` および `getProtoPath(name)` による実行環境に依存しない `.proto` パス解決                     |
| `@mtg-card-stock/contracts/loader-options` | `PROTO_LOADER_OPTIONS`、`loadProtoPackage`、`loadGrpcServiceConstructor` による汎用 Proto ロードヘルパー |
| `@mtg-card-stock/contracts/types`          | `GrpcRequest` / `GrpcResponse` / `LogicResultWirePayload` 共通エンベロープ型定義                         |
| `@mtg-card-stock/contracts/messages`       | Discord 応答・エラー理由コード変換用の多言語メッセージ辞書（`MESSAGES.ja.*`）                            |

---

## コンテナ組み込み・通信契約アーキテクチャ

各コンテナの Runtime ステージへ `/app/packages/contracts/proto/*.proto` がそのままコピーされ、`@grpc/proto-loader` が実行時に `PROTO_DIR` から同一の `.proto` ファイルを読み込むことで、Gateway コンテナと Microservice コンテナ間のスキーマ整合性を保証します。

```mermaid
flowchart LR
    subgraph ContractsPkg["@mtg-card-stock/contracts (/app/packages/contracts)"]
        Protos["proto/*.proto\n(common / utility / identity / auth / feature / backend)"]
        Msgs["messages/index.ts\n(MESSAGES.ja)"]
    end

    BotContainers["Discord Bot Containers\n(discord-operation-receiver)"]
    BFFContainer["BFF Container\n(backend-api :50051)"]
    SvcContainers["Microservice Containers\n(:50052 ~ :50055)"]

    Protos -->|"Client Proto Load"| BotContainers
    Msgs -->|"Vite SSR Bundle"| BotContainers
    Protos -->|"Server & Client Proto Load"| BFFContainer
    Protos -->|"Server Proto Load"| SvcContainers
```

---

## ディレクトリ構造

```text
packages/contracts/
├── package.json
├── paths.ts
├── loader-options/
│   └── index.ts
├── messages/
│   └── index.ts
├── proto/
│   ├── auth.proto
│   ├── backend.proto
│   ├── common.proto
│   ├── feature.proto
│   ├── identity.proto
│   └── utility.proto
└── tests/
    └── contractsProto.test.ts
```
