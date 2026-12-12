import type { IConfigProvider } from "../IConfigProvider.js";

/**
 * GCP Secret Manager から値を取得するプロバイダ。
 * 本番・ステージング環境で使用。
 *
 * 環境変数:
 * - GCP_PROJECT_ID: GCP プロジェクト ID（必須）
 * - GCP_SECRET_PREFIX: シークレット名のプレフィックス（オプション、デフォルト: ""）
 *
 * Secret Manager のシークレット名は `${prefix}${key}` の形式で解決される。
 * 例: prefix="mtg-card-stock-" / key="DISCORD_BOT_TOKEN"
 *     → Secret Manager 名: "mtg-card-stock-DISCORD_BOT_TOKEN"
 */
export class GcpSecretManagerProvider implements IConfigProvider {
  private client: InstanceType<
    typeof import("@google-cloud/secret-manager").SecretManagerServiceClient
  > | null = null;
  private readonly projectId: string;
  private readonly prefix: string;

  constructor() {
    const projectId = process.env.GCP_PROJECT_ID;
    if (!projectId) {
      throw new Error(
        "GCP_PROJECT_ID is required when using secret-manager provider",
      );
    }
    this.projectId = projectId;
    this.prefix = process.env.GCP_SECRET_PREFIX ?? "";
  }

  private async getClient() {
    if (this.client) return this.client;

    const { SecretManagerServiceClient } = await import(
      "@google-cloud/secret-manager"
    );
    this.client = new SecretManagerServiceClient();
    return this.client;
  }

  async get(key: string): Promise<string | undefined> {
    try {
      const client = await this.getClient();
      const secretName = `projects/${this.projectId}/secrets/${this.prefix}${key}/versions/latest`;
      const [version] = await client.accessSecretVersion({
        name: secretName,
      });
      const payload = version.payload?.data;
      if (!payload) return undefined;

      return typeof payload === "string"
        ? payload
        : new TextDecoder().decode(payload as Uint8Array);
    } catch (error: unknown) {
      // シークレットが見つからない場合は undefined を返す
      if (
        error instanceof Error &&
        "code" in error &&
        (error as { code: number }).code === 5
      ) {
        return undefined;
      }
      throw error;
    }
  }
}
