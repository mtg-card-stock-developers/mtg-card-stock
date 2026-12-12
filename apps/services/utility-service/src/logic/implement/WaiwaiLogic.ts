import "reflect-metadata";
import type { WaiwaiResultDto } from "@mtg-card-stock/core/entities/dto";
import { injectable } from "inversify";
import type { IWaiwaiLogic } from "../interfaces/IWaiwaiLogic.ts";

@injectable()
export class WaiwaiLogic implements IWaiwaiLogic {
  execute(): WaiwaiResultDto {
    return { message: "waiwai" };
  }
}
