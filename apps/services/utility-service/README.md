# utility-service

mtg-card-stock システム内の汎用的なユーティリティ RPC を提供するマイクロサービス。
最新のアーキテクチャ詳細は [docs/services/utility-service.md](../../../docs/services/utility-service.md) を参照してください。

---

## 概要

| 項目         | 内容                             |
| ------------ | -------------------------------- |
| パッケージ名 | `@mtg-card-stock/utility-service` |
| パッケージ層 | Service                          |
| プロトコル   | gRPC (utility.proto)             |
| 言語         | TypeScript (ESM)                 |
| ORM          | なし                             |
| DI           | Inversify                        |
| ロガー       | Pino                             |
| ビルド       | Vite (esbuild)                   |
| テスト       | Vitest                           |

---

## 機能と実装詳細

### 🚀 主な機能

- **動作確認・テスト用エンドポイント:** Discordからのテストコマンド (`/waiwai`) などに対し、正常にバックエンド・各マイクロサービス間での疎通が行えているかを検証するための中継・応答を提供する。
- **システムユーティリティの集約:** 今後、他サービスに依存しない単独のユーティリティ処理（汎用フォーマット変換、通知ルーティングなど）が増える際の受け皿として機能。

### 🛠 実装のハイライト

- **シンプルな 3 層構造:** 軽量な機能要求に合わせてデータベースアクセス層(`Repository`層)を持たず、Server → Handler → Logic というシンプルなコールフローで実装されています。
- **gRPC の最新基盤:** Pino による構造化ロギング、grpc-health-check による標準化されたヘルスチェック機能等、mtg-card-stockのバックエンドとしての標準ボイラープレートを具備。

---

## アーキテクチャ

Repositoryを持たないため、軽量な3層アーキテクチャとなります。

```mermaid
graph TD
    Client[gRPC Client] -->|RPC 呼び出し| Interceptor[loggingInterceptor]
    Interceptor --> Handler[UtilityHandler]
    Handler -->|toGrpcError| GrpcErrors[grpcErrors.ts]
    Handler --> Logic[WaiwaiLogic]
    Server[GrpcServer] -->|サービス登録| Handler
    Server -->|ヘルスチェック| Health[grpc-health-check]
    DI[di.config.ts] -->|コンテナ構築| Server
    DI --> Handler
    DI --> Logic
    DI --> Interceptor
    Config[server.config.ts] -->|設定ロード| DI
```

---

## ディレクトリ構造

```
utility-service/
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
│   ├── main.ts               # エントリポイント
│   ├── DITypes.ts            # DI シンボル定義
│   ├── di.config.ts          # DI コンテナ構成 (async)
│   ├── errors.ts             # カスタムエラークラス
│   ├── config/               
│   ├── infrastructure/       
│   ├── handler/              # gRPC ハンドラ層
│   │   ├── grpcErrors.ts     
│   │   ├── grpcTypes.ts      
│   │   ├── grpcWrapper.ts    
│   │   ├── implement/        
│   │   └── interfaces/       
│   ├── logic/                # ビジネスロジック層
│   │   ├── implement/
│   │   │   └── WaiwaiLogic.ts
│   │   └── interfaces/
│   │       └── IWaiwaiLogic.ts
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

すべての設定値は `@mtg-card-stock/core/config` 経由で取得されます。

| 変数名              | 必須 | デフォルト | 説明                                                            |
| ------------------- | ---- | ---------- | --------------------------------------------------------------- |
| `CONFIG_PROVIDER`   | No   | `env`      | 設定の取得元 (`env` \| `secret-manager`)                        |
| `GRPC_PORT`         | No   | `50052`    | gRPC サーバーのリスニングポート                                 |
| `LOG_LEVEL`         | No   | `info`     | ログレベル (`trace`\|`debug`\|`info`\|`warn`\|`error`\|`fatal`) |
| `TLS_CERT_PATH`     | No   | —          | TLS 証明書ファイルパス                                          |
| `TLS_KEY_PATH`      | No   | —          | TLS 秘密鍵ファイルパス                                          |
| `GCP_PROJECT_ID`    | No   | —          | GCP プロジェクト ID                                             |
| `GCP_SECRET_PREFIX` | No   | —          | Secret Manager キーのプレフィックス                             |

---

## コマンド

```bash
# 開発サーバー起動 (vite-node)
pnpm run dev

# ビルド (Vite)
pnpm run build

# 本番起動
pnpm run start

# テスト実行 (Vitest)
pnpm run test
```
