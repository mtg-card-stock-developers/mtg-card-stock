import { RepoTypes as SharedRepoTypes } from "@mtg-card-stock/service-shared/bootstrap";

export {
  CommonTypes,
  ServerTypes,
} from "@mtg-card-stock/service-shared/bootstrap";

export const RepoTypes = {
  ...SharedRepoTypes,
  BotFeatureRepository: Symbol.for("BotFeatureRepository"),
  FeatureToggleRepository: Symbol.for("FeatureToggleRepository"),
} as const;

export const LogicTypes = {
  BotFeatureLogic: Symbol.for("BotFeatureLogic"),
  FeatureToggleLogic: Symbol.for("FeatureToggleLogic"),
} as const;

export const HandlerTypes = {
  FeatureHandler: Symbol.for("FeatureHandler"),
} as const;
