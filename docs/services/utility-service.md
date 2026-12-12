# utility-service

システム全体の E2E 疎通確認（`/waiwai`）および DB 非依存の軽量ユーティリティ RPC を提供するマイクロサービスです。

---

## 概要

| 項目                | 内容                               |
| :------------------ | :--------------------------------- |
| パッケージ名        | `@mtg-card-stock/utility-service`   |
| ディレクトリ        | `apps/services/utility-service`    |
| パッケージ層        | Service                            |
| プロトコル / ポート | gRPC (`utility.proto`) / `50052`   |
| 論理 DB / ORM       | なし（ステートレス）               |
| 言語 / ランタイム   | TypeScript (ESM) / Node.js 24      |
| DI / ロガー         | Inversify / Pino (+ OpenTelemetry) |
| ビルド / テスト     | Vite (esbuild SSR) / Vitest        |

---

## 機能と設計ハイライト

### 1. Gateway 〜 BFF 〜 Microservice 間の E2E ヘルス・疎通検証

- Discord 上の `/waiwai` コマンドから `discord-operation-receiver` → `backend-api (:50051)` → `utility-service (:50052)` までの一連の gRPC パイプライン・認可チェック・メッセージ応答が正常に機能しているかを即座に検証できます。

### 2. ステートレスな 3 層クリーンアーキテクチャ

- 永続化層を持たないため `Server → Handler → Logic` の軽量な 3 層構造を採用しつつ、Inversify DI・Pino ロギングインターセプター・`grpc-health-check`・Graceful Shutdown など他マイクロサービスと同一の標準基盤を備えています。

---

## アーキテクチャ

```mermaid
flowchart TD
    BA["backend-api (:50051)"] -->|"gRPC utility.proto (:50052)"| Server["Server Layer (GrpcServer + loggingInterceptor + HealthCheck)"]
    Server --> Handler["Handler Layer (UtilityHandler)"]
    Handler --> Logic["Logic Layer (WaiwaiLogic)"]
```

### 公開 gRPC エンドポイント（`utility.proto`）

| RPC      | リクエスト    | レスポンス                               | 説明               |
| :------- | :------------ | :--------------------------------------- | :----------------- |
| `Waiwai` | `GrpcRequest` | `GrpcResponse` (`{ message: "waiwai" }`) | 疎通確認応答を返却 |

---

## コンテナアーキテクチャ

データベースや外部ボリュームへの依存を一切持たない完全ステートレスな `distroless` コンテナ（`mtg-card-stock-utility-service`）として、内部ポート `50052` で最速起動します。

```mermaid
flowchart LR
    subgraph Build["Multi-stage Image Build (staging / production)"]
        Builder["Builder Stage\nnode:24-trixie-slim\npnpm install + vite build"] -->|"dist/main.js +\ngrpc deps"| RuntimeImg["Runtime Stage\ngcr.io/distroless/nodejs24-debian13:nonroot\nInternal Port: 50052"]
    end

    subgraph Net["mtg-card-stock-network"]
        BA["mtg-card-stock-backend-api\n(:50051)"]
        US["Container:\nmtg-card-stock-utility-service\n(Internal Port :50052 / Stateless)"]
    end

    RuntimeImg -.-> US
    BA -->|"gRPC utility.proto (:50052)"| US
```

---

## ディレクトリ構造

```text
apps/services/utility-service/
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
│   ├── infrastructure/
│   │   └── config/
│   │       ├── ConfigTypes.ts
│   │       ├── DIContainerTypes.ts
│   │       └── Loaders.ts
│   ├── server/
│   │   └── implement/GrpcServer.ts
│   ├── handler/
│   └── logic/
│       ├── implement/WaiwaiLogic.ts
│       └── interfaces/IWaiwaiLogic.ts
└── tests/
```

---

## 環境変数

| 変数名                                 | 必須 | デフォルト | 説明                                           |
| :------------------------------------- | :--: | :--------- | :--------------------------------------------- |
| `CONFIG_PROVIDER`                      |  —   | `env`      | `env` または `secret-manager`                  |
| `GRPC_PORT`                            |  —   | `50052`    | gRPC リスニングポート                          |
| `LOG_LEVEL`                            |  —   | `info`     | Pino ログレベル                                |
| `TLS_CERT_PATH` / `TLS_KEY_PATH`       |  —   | —          | TLS 有効時の証明書・秘密鍵パス                 |
| `GCP_PROJECT_ID` / `GCP_SECRET_PREFIX` |  —   | —          | `CONFIG_PROVIDER=secret-manager` 時の GCP 設定 |

---

## コマンド

```bash
# 開発起動 (vite-node watch)
pnpm --filter @mtg-card-stock/utility-service dev

# ビルド (Vite SSR)
pnpm --filter @mtg-card-stock/utility-service build

# 型チェック / 単体テスト
pnpm --filter @mtg-card-stock/utility-service typecheck
pnpm --filter @mtg-card-stock/utility-service test
```
