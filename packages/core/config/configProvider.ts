import type { IConfigProvider } from "./IConfigProvider.js";
import { EnvProvider } from "./providers/envProvider.js";
import { GcpSecretManagerProvider } from "./providers/gcpSecretManagerProvider.js";

let cachedProviderType: string | undefined;
let cachedProvider: IConfigProvider | undefined;

/**
 * CONFIG_PROVIDER 環境変数に基づいてプロバイダを解決する。
 *
 * - "env"            → EnvProvider（デフォルト）
 * - "secret-manager" → GcpSecretManagerProvider
 */
function resolveProvider(): IConfigProvider {
  const providerType = process.env.CONFIG_PROVIDER ?? "env";
  if (cachedProvider && cachedProviderType === providerType) {
    return cachedProvider;
  }

  switch (providerType) {
    case "secret-manager":
      cachedProvider = new GcpSecretManagerProvider();
      break;
    case "env":
      cachedProvider = new EnvProvider();
      break;
    default:
      throw new Error(`Unknown CONFIG_PROVIDER: ${providerType}`);
  }
  cachedProviderType = providerType;
  return cachedProvider;
}

/**
 * 指定キーの設定値を取得する。
 * 見つからない場合は `undefined` を返す。
 */
export async function getConfig(key: string): Promise<string | undefined> {
  return resolveProvider().get(key);
}

/**
 * 指定キーの設定値を取得する。
 * 見つからない場合はデフォルト値を返す。
 */
export async function getConfigOrDefault(
  key: string,
  defaultValue: string,
): Promise<string> {
  return (await resolveProvider().get(key)) ?? defaultValue;
}

/**
 * 指定キーの設定値を取得する。
 * 見つからない場合はエラーをスローする。
 */
export async function requireConfig(key: string): Promise<string> {
  const value = await resolveProvider().get(key);
  if (value === undefined || value === "") {
    throw new Error(`Required config "${key}" is not set`);
  }
  return value;
}
