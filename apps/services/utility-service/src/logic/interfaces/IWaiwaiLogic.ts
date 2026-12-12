import type { WaiwaiResultDto } from "@mtg-card-stock/core/entities/dto";

export interface IWaiwaiLogic {
  execute(): WaiwaiResultDto;
}
