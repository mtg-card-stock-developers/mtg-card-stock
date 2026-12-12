export type {
  GrpcRequest,
  GrpcResponse,
} from "@mtg-card-stock/contracts/types";

export type WaiwaiRequest = Record<string, never>;

export interface WaiwaiResponse {
  message: string;
}
