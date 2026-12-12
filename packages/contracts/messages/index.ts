import type { LogicErrorReasonValue } from "@mtg-card-stock/core/errors";

export const MESSAGES = {
  ja: {
    COMMON: {
      COMMAND_START_FAILED: "コマンドの処理を開始できませんでした",
      GUILD_REQUIRED: "サーバー内で実行してください",
      COMMUNITY_NOT_REGISTERED: "コミュニティが登録されていません",
      BACKEND_COMMUNICATION_FAILED: "バックエンドとの通信に失敗しました",
      TIMEOUT: "タイムアウトしました",
      PROCESSING_COMPLETED:
        "処理が完了しました、結果はチャンネルに投稿されます",
      FEATURE_DISABLED: "この機能は有効化されていません",
      PERMISSION_DENIED: "このコマンドを実行する権限がありません",
      UNKNOWN_ROLE: "不明なロール",
      UNKNOWN_COMMAND: "そんなコマンドはないよ！っ",
      INTERNAL_ERROR: "内部エラーが発生しました",
    },
    ROLE_CREATE: {
      SUCCESS: "カスタムロールを作成しました",
      FAILED: "カスタムロールの作成に失敗しました",
      OPTION_NAME_DESCRIPTION: "カスタムロール名",
    },
    ROLE_DELETE: {
      NOT_FOUND: "カスタムロールが見つかりませんでした",
      SELECT_PLACEHOLDER: "削除するカスタムロールを選択してください",
      SELECT_PROMPT: "削除するカスタムロールを選択してください：",
      SUCCESS: "カスタムロールの削除が完了しました",
      FAILED: "削除に失敗しました",
    },
    ROLE_PERM: {
      CUSTOM_ROLE_NOT_FOUND: "カスタムロールが見つかりませんでした",
      SELECT_CUSTOM_ROLE_PLACEHOLDER: "カスタムロールを選択してください",
      SELECT_CUSTOM_ROLE_PROMPT:
        "カスタムロールを選択してコマンド権限を設定してください：",
      SELECT_CATEGORY_PLACEHOLDER: "コマンドカテゴリを選択してください",
      SELECT_CATEGORY_PROMPT: (roleName: string) =>
        `カスタムロール「${roleName}」のコマンド権限を設定：\nまずカテゴリを選択してください`,
      SELECT_COMMAND_PLACEHOLDER: "コマンドを選択してください",
      SELECT_COMMAND_PROMPT: (categoryName: string) =>
        `カテゴリ「${categoryName}」のコマンドを選択してください：`,
      COMMAND_NOT_FOUND: "コマンドが見つかりませんでした",
      SELECT_PERMISSION_PROMPT: (commandName: string) =>
        `コマンド「${commandName}」の権限を選択してください：`,
      SUCCESS: "権限の更新が完了しました",
      FAILED: "権限の更新に失敗しました",
      ALLOW: "許可",
      DENY: "拒否",
      UNSET: "未設定",
    },
    ROLE_BIND: {
      DISCORD_ROLE_NOT_FOUND: "Discordロールが見つかりませんでした",
      SELECT_DISCORD_ROLE_PLACEHOLDER: "Discordロールを選択してください",
      SELECT_DISCORD_ROLE_PROMPT:
        "Discordロールを選択してカスタムロールの紐づけを管理してください：",
      ROLE_NOT_REGISTERED: "ロールがシステムに登録されていません",
      CUSTOM_ROLE_NOT_FOUND: "カスタムロールが見つかりませんでした",
      SELECT_CUSTOM_ROLE_PLACEHOLDER: "カスタムロールを選択してください",
      SELECT_CUSTOM_ROLE_PROMPT: (roleName: string) =>
        `Discordロール「${roleName}」に対するカスタムロールを選択してください：\n✅=紐づけ済み ❌=未紐づけ`,
      ALREADY_BOUND: (otherRoleName: string) =>
        `このDiscordロールは既に別のカスタムロール「${otherRoleName}」に紐づけられています。\n先にそちらの紐づけを解除してください。`,
      SELECT_ACTION_PROMPT: (discordRoleName: string, customRoleName: string) =>
        `Discordロール「${discordRoleName}」とカスタムロール「${customRoleName}」の操作を選択してください：`,
      UNKNOWN_ROLE: "不明なカスタムロール",
      BOUND: "紐づけ済み",
      UNBOUND: "未紐づけ",
    },
    ROLE_SYSBIND: {
      DISCORD_ROLE_NOT_FOUND: "Discordロールが見つかりませんでした",
      SELECT_DISCORD_ROLE_PLACEHOLDER: "Discordロールを選択してください",
      SELECT_DISCORD_ROLE_PROMPT:
        "Discordロールを選択してビルトインロールの紐づけを管理してください：",
      ROLE_NOT_REGISTERED: "ロールがシステムに登録されていません",
      PREDEFINED_ROLE_NOT_EXIST: "ビルトインロールが存在しません",
      SELECT_PREDEFINED_ROLE_PLACEHOLDER: "ビルトインロールを選択してください",
      SELECT_PREDEFINED_ROLE_PROMPT: (roleName: string) =>
        `Discordロール「${roleName}」に対するビルトインロールを選択してください：\n✅=紐づけ済み ❌=未紐づけ`,
      PREDEFINED_ROLE_NOT_FOUND: "ビルトインロールが見つかりませんでした",
      UNBIND: "紐づけを解除",
      BIND: "紐づける",
      ALREADY_BOUND: (otherRoleName: string) =>
        `このDiscordロールは既に別のビルトインロール「${otherRoleName}」に紐づけられています。\n先にそちらの紐づけを解除してください。`,
      SELECT_ACTION_PROMPT: (
        discordRoleName: string,
        predefinedRoleName: string,
      ) =>
        `Discordロール「${discordRoleName}」とビルトインロール「${predefinedRoleName}」の操作を選択してください：`,
      UNKNOWN_ROLE: "不明なビルトインロール",
      BOUND: "紐づけ済み",
      UNBOUND: "未紐づけ",
    },
    ROLE_ACTION: {
      SUCCESS: "操作が完了しました",
      FAILED: "操作に失敗しました",
    },
    FEATURE_TOGGLE: {
      NOT_FOUND: "設定可能な機能が見つかりませんでした",
      SELECT_PLACEHOLDER: "切り替える機能を選択してください",
      SELECT_PROMPT: "設定を変更する機能を選択してください：",
      FEATURE_NOT_FOUND: "機能が見つかりませんでした",
      SELECT_ACTION_PROMPT: (featureName: string) =>
        `機能「${featureName}」の状態を選択してください：`,
      ENABLE: "ONにする",
      DISABLE: "OFFにする",
      SUCCESS: (featureName: string, isEnabled: boolean) =>
        `機能「${featureName}」を **${isEnabled ? "ON" : "OFF"}** に変更しました。`,
      FAILED: (featureName: string) =>
        `機能「${featureName}」の変更に失敗しました。`,
    },
    REASONS: {
      CUSTOM_ROLE_ALREADY_EXISTS:
        "同じ名前のカスタムロールが既に存在するよ！っ",
      CUSTOM_ROLE_CREATED: "カスタムロールを作成したよ！っ",
      CUSTOM_ROLE_CREATE_FAILED: "カスタムロールの作成に失敗したよ！っ",
      CUSTOM_ROLE_NOT_FOUND: "カスタムロールが見つからなかったよ！っ",
      CUSTOM_ROLE_DELETED: "カスタムロールを削除したよ！っ",
      CUSTOM_ROLE_DELETE_FAILED: "カスタムロールの削除に失敗したよ！っ",
      ROLE_CUSTOM_ROLE_ALREADY_BOUND:
        "このロールは既にカスタムロールに紐づけられているよ！っ",
      ROLE_CUSTOM_ROLE_BOUND: "ロールをカスタムロールに紐づけたよ！っ",
      ROLE_CUSTOM_ROLE_BIND_FAILED: "ロールの紐づけに失敗したよ！っ",
      ROLE_CUSTOM_ROLE_NOT_BOUND:
        "このロールはカスタムロールに紐づけられていないよ！っ",
      ROLE_CUSTOM_ROLE_RELEASED: "ロールの紐づけを解除したよ！っ",
      ROLE_CUSTOM_ROLE_RELEASE_FAILED: "ロールの紐づけ解除に失敗したよ！っ",
      COMMAND_PERMISSION_ALLOWED: "コマンドの実行権限を許可したよ！っ",
      COMMAND_PERMISSION_DENIED: "コマンドの実行権限を拒否したよ！っ",
      COMMAND_PERMISSION_UPDATE_FAILED:
        "コマンドの実行権限の更新に失敗したよ！っ",
      PREDEFINED_ROLE_ALREADY_BOUND:
        "このロールは既に事前定義ロールに紐づけられているよ！っ",
      PREDEFINED_ROLE_BOUND: "ロールを事前定義ロールに紐づけたよ！っ",
      PREDEFINED_ROLE_BIND_FAILED: "ロールの紐づけに失敗したよ！っ",
      PREDEFINED_ROLE_NOT_BOUND:
        "このロールは事前定義ロールに紐づけられていないよ！っ",
      PREDEFINED_ROLE_RELEASED: "ロールの紐づけを解除したよ！っ",
      PREDEFINED_ROLE_RELEASE_FAILED: "ロールの紐づけ解除に失敗したよ！っ",
      PREDEFINED_ROLE_NOT_FOUND: "指定された事前定義ロールが存在しません",
    } satisfies Record<LogicErrorReasonValue, string>,
  },
} as const;

export type LocaleMessages = typeof MESSAGES.ja;
