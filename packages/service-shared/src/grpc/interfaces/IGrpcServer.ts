import type { GrpcServerStartDto } from "@mtg-card-stock/core/entities/dto";

export interface IGrpcServer {
  start(params: GrpcServerStartDto | number): Promise<void>;
  stop(): Promise<void>;
}
