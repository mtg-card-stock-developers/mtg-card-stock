import * as grpc from "@grpc/grpc-js";
import { loadGrpcServiceConstructor } from "@mtg-card-stock/contracts/loader-options";
import type { GrpcResponse } from "@mtg-card-stock/contracts/types";
import { injectable } from "inversify";
import { restoreAppErrorFromResult } from "./grpcErrors.js";

export interface GrpcClientConnectionOptions {
  protoFile: string;
  packageName: string;
  serviceName: string;
  targetUrl: string;
  useTls: boolean;
}

/**
 * 下流マイクロサービスへの gRPC クライアント共通基底クラス。
 * クライアント初期化 Promise のキャッシュ（並行呼び出し時の二重生成防止）と、
 * `GrpcRequest` / `GrpcResponse` エンベロープの送受信・ドメイン例外復元を提供する。
 */
@injectable()
export abstract class BaseGrpcClient {
  private clientPromise: Promise<
    InstanceType<grpc.ServiceClientConstructor>
  > | null = null;

  protected abstract getConnectionOptions(): GrpcClientConnectionOptions;

  protected getClient(): Promise<InstanceType<grpc.ServiceClientConstructor>> {
    if (!this.clientPromise) {
      const opts = this.getConnectionOptions();
      this.clientPromise = loadGrpcServiceConstructor(
        opts.protoFile,
        opts.packageName,
        opts.serviceName,
      )
        .then(
          (ServiceCtor) =>
            new ServiceCtor(
              opts.targetUrl,
              opts.useTls
                ? grpc.credentials.createSsl()
                : grpc.credentials.createInsecure(),
            ),
        )
        .catch((err) => {
          this.clientPromise = null;
          throw err;
        });
    }
    return this.clientPromise;
  }

  protected async callUnary<TReq extends object, TRes>(
    methodName: string,
    request: TReq,
    options?: {
      metadata?: grpc.Metadata;
      timeoutMs?: number;
    },
  ): Promise<TRes> {
    const client = await this.getClient();
    return new Promise<TRes>((resolve, reject) => {
      const grpcReq = { data: JSON.stringify(request) };
      const metadata = options?.metadata ?? new grpc.Metadata();
      const callOptions: grpc.CallOptions = {};
      if (options?.timeoutMs) {
        callOptions.deadline = new Date(Date.now() + options.timeoutMs);
      }

      const rpcFn = (
        client as unknown as Record<string, (...args: unknown[]) => void>
      )[methodName];
      if (typeof rpcFn !== "function") {
        reject(new Error(`gRPC client method "${methodName}" does not exist`));
        return;
      }

      rpcFn.call(
        client,
        grpcReq,
        metadata,
        callOptions,
        (error: grpc.ServiceError | null, response: GrpcResponse) => {
          if (error) {
            reject(error);
            return;
          }
          if (response && !response.ok) {
            reject(restoreAppErrorFromResult(response));
            return;
          }
          if (response && typeof response === "object" && "data" in response) {
            if (response.data && response.data !== "null") {
              resolve(JSON.parse(response.data) as TRes);
            } else {
              resolve({
                ok: response.ok,
                code: response.code,
                data: response.data === "null" ? undefined : response.data,
              } as unknown as TRes);
            }
            return;
          }
          resolve(response as unknown as TRes);
        },
      );
    });
  }
}
