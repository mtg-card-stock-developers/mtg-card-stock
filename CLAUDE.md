# CLAUDE.md — `mtg-card-stock` AI Loop Engineering Guidelines

このドキュメントは、Claude Code が本リポジトリで自律調査・自動実装・差分監査を行う際のプロジェクト規約を定義します。

## 1. 必須品質ゲートコマンド
コード変更後は必ずルートディレクトリで `.github/toheros.config.json` の `commands` に定義された以下のコマンドを実行し、すべてエラーゼロで通過させてください。

```bash
pnpm lint          # 静的解析・フォーマットチェック
pnpm typecheck     # 型チェック (tsc --noEmit 等)
pnpm build         # ビルド検証
pnpm test          # 単体テスト実行
```

## 2. アーキテクチャ・コーディング規約
- 本リポジトリは Discord Bot・gRPC マイクロサービスバックエンド（Node.js 24 + `pnpm@10.11.0` workspace モノレポ + TypeScript + Biome + Vitest + Drizzle ORM）です。
- DI コンテナ（InversifyJS）と `BaseGrpcServer` / `BaseLogic`（`@mtg-card-stock/service-shared`）および `@mtg-card-stock/discord-shared` の既存パターンに従い、不要な依存パッケージの追加は行わないこと。
- フォーマッタ・リンタは **Biome (`biome.json`)** を使用しており、ESLint / Prettier は使用しない。
- ESM (`"type": "module"`) 構成のため、相対インポートの拡張子規約や `tsconfig.json` の設定を崩さないこと。
- 仕様書（Issue 本文）に記載されたスコープ外のファイルのリファクタリングや無関係なフォーマット変更を含めないこと。
- 機能追加・バグ修正を行う際は、対応する単体テストを追加または更新すること。

## 3. 自動実装のリスク判定と保護領域（変更禁止パス）
- AI 自動実装の対象は **`AI` ラベルが付与され、かつ `(Impact, Severity)` が `Low×Low` / `Low×Medium` / `Medium×Low` のタスクのみ** です。
- `.github/toheros.config.json` の `guardrails.protectedGlobs` に指定された以下の保護領域は **絶対に変更しないでください**：
  - `packages/contracts/**/*.proto`, `buf.yaml`（gRPC Proto スキーマ）
  - `apps/migraters/**`, `infrastructure/database/**`（DB スキーマ・マイグレーション）
  - `apps/services/auth-service/**`（RBAC 認可コア）
  - `packages/core/**`, `packages/service-shared/**`（全サービス共通ランタイム基盤）
  - `.github/**`, `environment/**`, `**/Dockerfile`, `package.json`, `pnpm-lock.yaml`, `package-lock.json`
- 既存のテストファイルや既存テストケース（`it()` / `test()`）を削除しないでください（新規テストケースの追加は推奨）。

## 4. ブランチ運用（Project 統合ブランチ）
- ブランチ名は `.github/toheros.config.json` の `branches.*` 設定に従います（`{{ISSUE_NUMBER}}` が Issue 番号に置き換わります）。本リポジトリでは `branches.issue` / `branches.childIssue` を `feature/issue-{{ISSUE_NUMBER}}`、`branches.projectBase` を `feature/base-issue-{{ISSUE_NUMBER}}` に設定しています（ベースブランチは `main`）。
- 単体 Issue の実装ブランチは `feature/issue-<番号>` とし、PR はベースブランチ（`main`）向けに作成されます。
- 親 Issue（`Project`）を子 Issue に分割すると、`feature/base-issue-<親Issue番号>` で統合ブランチが作成されます。子 Issue のブランチ（`feature/issue-<番号>`）の PR はこの統合ブランチ向けに作成され、子 Issue の変更は統合ブランチ上に順に積み上がります。
- 子 Issue の PR は、統合ブランチ上の先行する子 Issue の変更を前提にしてよいですが、各 PR 単体で品質ゲートを通過させ、統合ブランチを常に動作可能な状態に保ってください。
- `branches.projectBase` で作られた統合ブランチを直接編集・リベース・強制 Push しないでください。
- すべての子 Issue が `Release` になると統合 PR（統合ブランチ → ベースブランチ）が作成されます。**統合 PR は人間がレビューしてマージします**（マージされた時点で親 Issue が `Done` になります）。

## 5. 言語・ロケール設定（i18n）
- Claude の出力言語（仕様書・PR 説明・監査コメントなどの自然文応答）と、エンジンの定型コメントおよび Issue / PR 内蔵テンプレートの表示言語は、`.github/toheros.config.json` の統合キー `language`（既定: `"ja"`）で決まります。`language` には 9 ロケール（`ja` / `en` / `zh-CN` / `zh-TW` / `es` / `fr` / `de` / `ko` / `pt`）の正規値または別名（`Japanese` / `日本語` / `en-US` / `Traditional Chinese` など）を指定でき、Claude には自然言語名（例: `ja` → `Japanese`）が渡されます。それ以外の自由記述の言語名（例: `Italian`）はそのまま Claude の出力言語になり、表示言語は英語（`en`）になります。旧キー `locale` は非推奨の互換キーで、有効な値なら表示言語として優先されます。
- 新しく追加するコードコメントやテスト名はリポジトリの既存の慣習または `language` 設定に合わせ、既存コードの識別子・コメント・型名・ファイルパスの言語はスコープ外で勝手に変更しないでください。

## 6. 設定ファイルとプライベート運用
- 設定ファイルは `.github/toheros.config.json` です。旧名 `.github/toheros.config.json` も後方互換のフォールバックとして読み込まれますが、新規導入では `toheros.config.json` を使用してください。
- エンジンを private fork で運用する場合、`uses:` は `${{ }}` で変数化できないため、導入先ごとに `.github/workflows/*.yml` の `uses:` を fork に書き換えてください。`orchestrator-repo` は `.github/toheros.config.json` の `orchestratorRepo` を fork に書き換え（caller の `resolve-config` ジョブがデフォルトブランチの値を読みます）、private 側の Actions アクセス許可（Settings → Actions → General → Access）も設定してください。
