import { describe, expect, it } from "vitest";
import {
  loadGrpcServiceConstructor,
  PROTO_LOADER_OPTIONS,
} from "../loader-options/index.js";
import { MESSAGES } from "../messages/index.js";

describe("proto & messages contract verification", () => {
  it("プラットフォーム基盤の各 proto が loadGrpcServiceConstructor で正常にロードできる", async () => {
    expect(PROTO_LOADER_OPTIONS.keepCase).toBe(true);

    const UtilityService = await loadGrpcServiceConstructor(
      "utility",
      "mtg_card_stock.utility",
      "UtilityService",
    );
    expect(UtilityService.service.Waiwai).toBeDefined();

    const AuthService = await loadGrpcServiceConstructor(
      "auth",
      "mtg_card_stock.auth",
      "AuthService",
    );
    expect(AuthService.service.CheckCustomRolePermission).toBeDefined();

    const FeatureService = await loadGrpcServiceConstructor(
      "feature",
      "mtg_card_stock.feature",
      "FeatureService",
    );
    expect(FeatureService.service.GetEnabledFeatures).toBeDefined();

    const IdentityService = await loadGrpcServiceConstructor(
      "identity",
      "mtg_card_stock.identity",
      "IdentityService",
    );
    expect(IdentityService.service.CommunityCreate).toBeDefined();

    const BackendService = await loadGrpcServiceConstructor(
      "backend",
      "mtg_card_stock.backend",
      "BackendService",
    );
    expect(BackendService.service.Waiwai).toBeDefined();
    expect(BackendService.service.GetEnabledFeatures).toBeDefined();
  });

  it("共通メッセージおよびエラー理由定義を参照できる", () => {
    expect(MESSAGES.ja.COMMON.GUILD_REQUIRED).toBeTruthy();
    expect(MESSAGES.ja.REASONS.CUSTOM_ROLE_CREATED).toBeTruthy();
  });
});
