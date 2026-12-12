import { readFileSync } from "node:fs";
import * as grpc from "@grpc/grpc-js";
import { loadGrpcServiceConstructor } from "@mtg-card-stock/contracts/loader-options";
import type { BaseServerConfig } from "@mtg-card-stock/core/config";
import type { GrpcServerStartDto } from "@mtg-card-stock/core/entities/dto";
import { HealthImplementation } from "grpc-health-check";
import { inject, injectable } from "inversify";
import type { Logger } from "pino";
import { CommonTypes, ServerTypes } from "../../bootstrap/DIContainerTypes.js";
import type { IGrpcServer } from "../interfaces/IGrpcServer.js";
import type { ILoggingInterceptorFactory } from "../interfaces/ILoggingInterceptor.js";

export interface GrpcServiceRegistration<THandler extends object = object> {
  protoFile: string;
  packageName: string;
  serviceName: string;
  handler: THandler;
  rpcMethodMap: Record<string, keyof THandler & string>;
}

/**
 * 全マイクロサービスおよび BFF Gateway 共通の gRPC サーバー基底クラス。
 * Proto ロード、インターセプター適用、HealthCheck (`grpc.health.v1.Health`)、
 * TLS / Insecure バインド、および Graceful Shutdown を一元管理する。
 */
@injectable()
export abstract class BaseGrpcServer implements IGrpcServer {
  @inject(CommonTypes.Logger)
  protected readonly logger!: Logger;

  @inject(ServerTypes.LoggingInterceptor)
  protected readonly loggingInterceptorFactory!: ILoggingInterceptorFactory;

  @inject(CommonTypes.ServerConfig)
  protected readonly config!: BaseServerConfig;

  private server: grpc.Server | null = null;
  private healthImpl: HealthImplementation | null = null;
  private registeredServiceFullNames: string[] = [];

  protected abstract get serverName(): string;
  protected abstract getRegistrations(): GrpcServiceRegistration[];

  async start(params: GrpcServerStartDto | number): Promise<void> {
    const port = typeof params === "number" ? params : params.port.getValue();
    const tlsCertPath =
      typeof params === "number"
        ? this.config.tlsCertPath
        : (params.tlsCertPath?.getValue() ?? this.config.tlsCertPath);
    const tlsKeyPath =
      typeof params === "number"
        ? this.config.tlsKeyPath
        : (params.tlsKeyPath?.getValue() ?? this.config.tlsKeyPath);

    const registrations = this.getRegistrations();
    const loadedConstructors = await Promise.all(
      registrations.map((reg) =>
        loadGrpcServiceConstructor(
          reg.protoFile,
          reg.packageName,
          reg.serviceName,
        ),
      ),
    );

    const loggingInterceptor = this.loggingInterceptorFactory(this.logger);
    this.server = new grpc.Server({
      interceptors: [loggingInterceptor],
    });

    const healthStatuses: Record<string, "SERVING" | "NOT_SERVING"> = {
      "": "SERVING",
    };
    this.registeredServiceFullNames = [];

    registrations.forEach((reg, idx) => {
      const ServiceCtor = loadedConstructors[idx];
      const impl: grpc.UntypedServiceImplementation = {};
      for (const [rpcName, methodName] of Object.entries(reg.rpcMethodMap)) {
        const fn = (reg.handler as Record<string, unknown>)[methodName];
        if (typeof fn !== "function") {
          throw new Error(
            `[${this.serverName}] Handler method "${methodName}" for RPC "${rpcName}" is not a function`,
          );
        }
        impl[rpcName] = fn.bind(reg.handler) as grpc.UntypedHandleCall;
      }
      this.server?.addService(ServiceCtor.service, impl);

      const fullServiceName = `${reg.packageName}.${reg.serviceName}`;
      this.registeredServiceFullNames.push(fullServiceName);
      healthStatuses[fullServiceName] = "SERVING";
    });

    this.healthImpl = new HealthImplementation(healthStatuses);
    this.healthImpl.addToServer(this.server);

    const credentials = this.createServerCredentials(tlsCertPath, tlsKeyPath);

    await new Promise<void>((resolve, reject) => {
      this.server?.bindAsync(
        `0.0.0.0:${port}`,
        credentials,
        (error: Error | null, boundPort: number) => {
          if (error) {
            reject(error);
          } else {
            this.logger.info(
              `${this.serverName} gRPC server listening on port ${boundPort}`,
            );
            resolve();
          }
        },
      );
    });
  }

  private createServerCredentials(
    tlsCertPath?: string,
    tlsKeyPath?: string,
  ): grpc.ServerCredentials {
    if (tlsCertPath && tlsKeyPath) {
      const cert = readFileSync(tlsCertPath);
      const key = readFileSync(tlsKeyPath);
      this.logger.info(
        `[${this.serverName}] TLS enabled for gRPC server with provided cert/key`,
      );
      return grpc.ServerCredentials.createSsl(null, [
        { cert_chain: cert, private_key: key },
      ]);
    }
    if (this.config.useTls) {
      throw new Error(
        `[${this.serverName}] USE_TLS is true, but TLS_CERT_PATH / TLS_KEY_PATH are not configured.`,
      );
    }
    return grpc.ServerCredentials.createInsecure();
  }

  async stop(): Promise<void> {
    if (this.healthImpl) {
      this.healthImpl.setStatus("", "NOT_SERVING");
      for (const fullName of this.registeredServiceFullNames) {
        this.healthImpl.setStatus(fullName, "NOT_SERVING");
      }
    }
    if (!this.server) return;
    const activeServer = this.server;
    this.server = null;
    return new Promise<void>((resolve, reject) => {
      activeServer.tryShutdown((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }
}
