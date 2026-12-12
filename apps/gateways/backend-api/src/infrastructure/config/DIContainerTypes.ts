import {
  CommonTypes,
  ServerTypes,
} from "@mtg-card-stock/service-shared/bootstrap";

export { CommonTypes, ServerTypes };

export const HandlerTypes = {
  UtilityHandler: Symbol.for("UtilityHandler"),
  FeatureHandler: Symbol.for("FeatureHandler"),
  IdentityHandler: Symbol.for("IdentityHandler"),
  AuthHandler: Symbol.for("AuthHandler"),
} as const;

export const ClientTypes = {
  UtilityServiceClient: Symbol.for("UtilityServiceClient"),
  AuthServiceClient: Symbol.for("AuthServiceClient"),
  FeatureServiceClient: Symbol.for("FeatureServiceClient"),
  IdentityServiceClient: Symbol.for("IdentityServiceClient"),
} as const;
