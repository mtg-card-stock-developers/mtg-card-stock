export {
  CommonTypes,
  ServerTypes,
} from "@mtg-card-stock/service-shared/bootstrap";

export const LogicTypes = {
  WaiwaiLogic: Symbol.for("WaiwaiLogic"),
} as const;

export const HandlerTypes = {
  UtilityHandler: Symbol.for("UtilityHandler"),
} as const;
