# discord-operation-receiver

Discord サーバーのデータ同期（Guild / Channel / Role / Member）および運用管理系スラッシュコマンド（`/feature-toggle`, `/role-*`, `/waiwai`）を専任する Gateway Bot アプリケーションです。

## パッケージ情報

| 項目           | 値                                                                                                  |
| :------------- | :-------------------------------------------------------------------------------------------------- |
| パッケージ名   | `@mtg-card-stock/discord-operation-receiver`                                                         |
| ディレクトリ   | `apps/gateways/discord-operation-receiver`                                                          |
| 認証環境変数   | `DISCORD_OPERATION_BOT_TOKEN` / `DISCORD_OPERATION_CLIENT_ID`                                       |
| 必要な Intents | `Guilds`, `GuildMessages`, `GuildMembers`                                                           |
| 共通基盤       | `@mtg-card-stock/discord-shared`                                                                     |
| 詳細設計書     | [docs/gateways/discord-operation-receiver.md](../../../docs/gateways/discord-operation-receiver.md) |
