export interface IFeatureServiceClient {
  /**
   * 指定サービスで有効になっているコマンド名の一覧を返す。
   * @param communityId  コミュニティID
   */
  getEnabledFeatures(communityId: number): Promise<string[]>;

  /**
   * 指定サービスで機能有効状態を切り替える。
   * @param communityId コミュニティID
   * @param featureName 機能名
   * @param isEnabled 有効にするかどうか
   */
  setFeatureToggle(
    communityId: number,
    featureName: string,
    isEnabled: boolean,
  ): Promise<boolean>;
  /**
   * システム全体のBot機能をすべて取得する
   */
  getAllBotFeatures(): Promise<
    { id: number; name: string; description: string }[]
  >;
}
