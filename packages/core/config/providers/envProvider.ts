import type { IConfigProvider } from "../IConfigProvider.js";

/**
 * 環境変数（process.env）から値を取得するプロバイダ。
 * ローカル開発や Docker Compose 環境で使用。
 */
export class EnvProvider implements IConfigProvider {
  async get(key: string): Promise<string | undefined> {
    return process.env[key];
  }
}
