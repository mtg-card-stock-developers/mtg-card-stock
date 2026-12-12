import { RepoTypes as SharedRepoTypes } from "@mtg-card-stock/service-shared/bootstrap";

export {
  CommonTypes,
  ServerTypes,
} from "@mtg-card-stock/service-shared/bootstrap";

export const RepoTypes = {
  ...SharedRepoTypes,
  PredefinedRoleRepository: Symbol.for("PredefinedRoleRepository"),
  PredefinedRoleCommandRepository: Symbol.for(
    "PredefinedRoleCommandRepository",
  ),
  RolePredefinedRoleRepository: Symbol.for("RolePredefinedRoleRepository"),
  RoleCustomRoleRepository: Symbol.for("RoleCustomRoleRepository"),
  CustomRoleRepository: Symbol.for("CustomRoleRepository"),
  CustomRoleCommandRepository: Symbol.for("CustomRoleCommandRepository"),
} as const;

export const LogicTypes = {
  PredefinedRoleLogic: Symbol.for("PredefinedRoleLogic"),
  CustomRoleLogic: Symbol.for("CustomRoleLogic"),
} as const;

export const HandlerTypes = {
  AuthHandler: Symbol.for("AuthHandler"),
} as const;
