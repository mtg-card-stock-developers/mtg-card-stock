import type { GrpcPort } from "../vo/GrpcPort.js";
import type { TlsCertPath } from "../vo/TlsCertPath.js";
import type { TlsKeyPath } from "../vo/TlsKeyPath.js";

/** gRPC サーバー起動パラメータを束ねる DTO */
export interface GrpcServerStartDto {
  readonly port: GrpcPort;
  readonly tlsCertPath?: TlsCertPath;
  readonly tlsKeyPath?: TlsKeyPath;
}
