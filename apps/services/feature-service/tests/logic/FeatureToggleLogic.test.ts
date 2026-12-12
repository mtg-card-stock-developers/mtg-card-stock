import type { FeatureToggleDto } from "@mtg-card-stock/core/entities/dto";
import {
  BotFeatureId,
  BotFeatureName,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import { NotFoundError } from "@mtg-card-stock/core/errors";
import type { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { FeatureToggleLogic } from "../../src/logic/implement/FeatureToggleLogic.ts";
import {
  createStubBotFeatureRepository,
  createStubFeatureToggleRepository,
  createTestContainer,
} from "../testHelpers.ts";

// テスト用VO生成ヘルパー
function communityId() {
  return new CommunityId(12345);
}
function featureName() {
  return new BotFeatureName("FEATURE_A");
}
function featureId() {
  return new BotFeatureId(1);
}

function makeToggleDto(isEnabled: boolean): FeatureToggleDto {
  return {
    featureName: featureName(),
    communityId: communityId(),
    isEnabled,
  };
}

describe("FeatureToggleLogic", () => {
  let container: Container;
  let logic: FeatureToggleLogic;

  function setup(
    overrides: {
      botFeatureRepo?: Partial<
        Parameters<typeof createStubBotFeatureRepository>[0]
      >;
      toggleRepo?: Partial<
        Parameters<typeof createStubFeatureToggleRepository>[0]
      >;
    } = {},
  ) {
    container = createTestContainer();
    container.bind(FeatureToggleLogic).toSelf();
    container
      .bind(RepoTypes.BotFeatureRepository)
      .toConstantValue(
        createStubBotFeatureRepository(overrides.botFeatureRepo ?? {}),
      );
    container
      .bind(RepoTypes.FeatureToggleRepository)
      .toConstantValue(
        createStubFeatureToggleRepository(overrides.toggleRepo ?? {}),
      );
    logic = container.get(FeatureToggleLogic);
  }

  describe("findEnabledByService()", () => {
    it("リポジトリが返す機能名リストをそのまま返すこと", async () => {
      const expected = [featureName()];
      setup({
        toggleRepo: {
          findEnabledByService: async () => expected,
        },
      });
      const result = await logic.findEnabledByService(communityId());
      expect(result).to.deep.equal(expected);
    });

    it("空配列を返すこと", async () => {
      setup({
        toggleRepo: {
          findEnabledByService: async () => [],
        },
      });
      const result = await logic.findEnabledByService(communityId());
      expect(result).to.have.lengthOf(0);
    });
  });

  describe("upsert()", () => {
    it("BotFeature が存在する場合に true を返すこと", async () => {
      setup({
        botFeatureRepo: {
          findByName: async () => ({
            id: featureId(),
            name: featureName(),
            description: null,
          }),
        },
        toggleRepo: {
          upsert: async () => true,
        },
      });
      const result = await logic.upsert(makeToggleDto(true));
      expect(result).to.be.true;
    });

    it("BotFeature が存在しない場合に NotFoundError をスローすること", async () => {
      setup({
        botFeatureRepo: {
          findByName: async () => undefined,
        },
      });
      try {
        await logic.upsert(makeToggleDto(true));
        expect.fail("should have thrown");
      } catch (err) {
        // BaseLogic.execute() は RepositoryError（サブクラス含む）を再スローするため、
        // NotFoundError がそのまま伝播する（RepositoryError でラップされない）
        expect(err).to.be.instanceOf(NotFoundError);
        expect((err as NotFoundError).message).to.include("FEATURE_A");
      }
    });

    it("upsert(false) でも BotFeature 検索を行うこと", async () => {
      let capturedIsEnabled: boolean | undefined;
      setup({
        botFeatureRepo: {
          findByName: async () => ({
            id: featureId(),
            name: featureName(),
            description: null,
          }),
        },
        toggleRepo: {
          upsert: async (data) => {
            capturedIsEnabled = data.isEnabled;
            return true;
          },
        },
      });
      await logic.upsert(makeToggleDto(false));
      expect(capturedIsEnabled).to.be.false;
    });
  });

  describe("isEnabled()", () => {
    it("リポジトリが true を返すとき true を返すこと", async () => {
      setup({
        toggleRepo: {
          isEnabled: async () => true,
        },
      });
      const result = await logic.isEnabled(featureName(), communityId());
      expect(result).to.be.true;
    });

    it("リポジトリが false を返すとき false を返すこと", async () => {
      setup({
        toggleRepo: {
          isEnabled: async () => false,
        },
      });
      const result = await logic.isEnabled(featureName(), communityId());
      expect(result).to.be.false;
    });
  });
});
