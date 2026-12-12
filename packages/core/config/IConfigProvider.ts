/**
 * Secret / Config プロバイダの共通インターフェース
 *
 * 環境変数や Secret Manager など、値の取得元を抽象化する。
 */
export interface IConfigProvider {
  /**
   * 指定キーの値を取得する。
   * 見つからない場合は `undefined` を返す。
   */
  get(key: string): Promise<string | undefined>;
}
