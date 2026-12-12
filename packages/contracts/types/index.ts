/**
 * common.proto の GrpcRequest / GrpcResponse エンベロープに対応する共通型定義
 */
export interface GrpcRequest {
  data: string;
}

export interface GrpcResponse {
  ok: boolean;
  code: string;
  data: string;
}

export interface LogicResultWirePayload<T = unknown> {
  ok: boolean;
  code: string;
  data?: T;
}
