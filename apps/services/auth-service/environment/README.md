# Environment Configuration

このディレクトリには環境ごとの設定ファイルを格納します。

## ディレクトリ構成

```
environment/
├── development/   # ローカル開発環境
├── staging/       # ステージング環境
├── production/    # 本番環境
└── testing/       # テスト環境
```

## 使い方

各ディレクトリに `.env` ファイル（または `config.ts` など）を配置してください。

### 必要な環境変数

| 変数名        | 説明             | 例                   |
| ------------- | ---------------- | -------------------- |
| `DB_HOST`     | MySQL ホスト     | `localhost`          |
| `DB_PORT`     | MySQL ポート     | `3306`               |
| `DB_USER`     | MySQL ユーザー   | `root`               |
| `DB_PASSWORD` | MySQL パスワード | `password`           |
| `DB_NAME`     | データベース名   | `mtg_card_stock_auth` |
| `LOG_LEVEL`   | ログレベル       | `info`               |

> [!NOTE]
> `.env` ファイルは `.gitignore` に追加し、Git にコミットしないでください。
> シークレット値は Google Secret Manager などのシークレット管理サービスを使用してください。
