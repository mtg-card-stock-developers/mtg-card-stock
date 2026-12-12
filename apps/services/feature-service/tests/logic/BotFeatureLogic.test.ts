import type { BotFeatureDto } from "@mtg-card-stock/core/entities/dto";
import { BotFeatureId, BotFeatureName } from "@mtg-card-stock/core/entities/vo";
import type { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { RepoTypes } from "../../src/infrastructure/config/DIContainerTypes.ts";
import { BotFeatureLogic } from "../../src/logic/implement/BotFeatureLogic.ts";
import {
  createStubBotFeatureRepository,
  createTestContainer,
} from "../testHelpers.ts";

// テスト用VO生成ヘルパー
function makeFeatureDto(id: number, name: string): BotFeatureDto {
  return {
    id: new BotFeatureId(id),
    name: new BotFeatureName(name),
    description: null,
  };
}

describe("BotFeatureLogic", () => {
  let container: Container;
  let logic: BotFeatureLogic;

  function setup(
    overrides: Partial<
      Parameters<typeof createStubBotFeatureRepository>[0]
    > = {},
  ) {
    container = createTestContainer();
    container.bind(BotFeatureLogic).toSelf();
    container
      .bind(RepoTypes.BotFeatureRepository)
      .toConstantValue(createStubBotFeatureRepository(overrides));
    logic = container.get(BotFeatureLogic);
  }

  describe("findAll()", () => {
    it("リポジトリが返す配列をそのまま返すこと", async () => {
      const features = [
        makeFeatureDto(1, "FEATURE_A"),
        makeFeatureDto(2, "FEATURE_B"),
      ];
      setup({ findAll: async () => features });
      const result = await logic.findAll();
      expect(result).to.deep.equal(features);
    });

    it("空配列を返すこと", async () => {
      setup({ findAll: async () => [] });
      const result = await logic.findAll();
      expect(result).to.have.lengthOf(0);
    });
  });

  describe("findByName()", () => {
    it("リポジトリが DTO を返す場合にそれを返すこと", async () => {
      const dto = makeFeatureDto(1, "FEATURE_A");
      setup({ findByName: async () => dto });
      const result = await logic.findByName(new BotFeatureName("FEATURE_A"));
      expect(result).to.deep.equal(dto);
    });

    it("リポジトリが undefined を返す場合に undefined を返すこと", async () => {
      setup({ findByName: async () => undefined });
      const result = await logic.findByName(new BotFeatureName("UNKNOWN"));
      expect(result).to.be.undefined;
    });
  });

  describe("findById()", () => {
    it("リポジトリが DTO を返す場合にそれを返すこと", async () => {
      const dto = makeFeatureDto(1, "FEATURE_A");
      setup({ findById: async () => dto });
      const result = await logic.findById(new BotFeatureId(1));
      expect(result).to.deep.equal(dto);
    });

    it("リポジトリが undefined を返す場合に undefined を返すこと", async () => {
      setup({ findById: async () => undefined });
      const result = await logic.findById(new BotFeatureId(999));
      expect(result).to.be.undefined;
    });
  });
});
