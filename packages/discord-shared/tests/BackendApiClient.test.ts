import "reflect-metadata";
import type * as grpc from "@grpc/grpc-js";
import { ServiceType } from "@mtg-card-stock/core/entities/vo";
import {
  AlreadyExistsError,
  ErrorCode,
  ValidationError,
} from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import type { GrpcConfig } from "../src/config/index.js";
import { SHARED_DI_TYPES } from "../src/DITypes.js";
import { BackendApiClient } from "../src/infrastructure/index.js";

const defaultGrpcConfig: GrpcConfig = {
  backendApiUrl: "localhost:50051",
  useTls: false,
  timeoutMs: 5_000,
  protoBasePath: "",
  protoFileName: "utility.proto",
  adminApiKey: "test-admin-key",
};

class TestableBackendApiClient extends BackendApiClient {
  public initCounts = new Map<string, number>();

  constructor(
    config: GrpcConfig,
    private readonly mockServices: Record<
      string,
      Record<string, (...args: any[]) => void> | (() => Promise<unknown>)
    >,
  ) {
    super(config);
  }

  protected override getServiceClient(
    protoFileName: string,
    packagePath: string,
    serviceName: string,
  ): Promise<InstanceType<grpc.ServiceClientConstructor>> {
    const key = `${packagePath}.${serviceName}`;
    const entry = this.mockServices[key];
    if (typeof entry === "function") {
      // Simulate custom loader via internal cache
      const cache = (
        this as unknown as {
          clientPromises: Map<
            string,
            Promise<InstanceType<grpc.ServiceClientConstructor>>
          >;
        }
      ).clientPromises;
      let p = cache.get(key);
      if (!p) {
        this.initCounts.set(key, (this.initCounts.get(key) ?? 0) + 1);
        p = (
          entry() as Promise<InstanceType<grpc.ServiceClientConstructor>>
        ).catch((err) => {
          cache.delete(key);
          throw err;
        });
        cache.set(key, p);
      }
      return p;
    }
    if (entry) {
      return Promise.resolve(
        entry as unknown as InstanceType<grpc.ServiceClientConstructor>,
      );
    }
    return super.getServiceClient(protoFileName, packagePath, serviceName);
  }
}

describe("BackendApiClient", () => {
  it("DI コンテナ経由で解決でき、waiwai() 成功時にメッセージとカスタム deadline を扱う", async () => {
    let capturedDeadline: Date | null = null;
    const container = new Container();
    container.bind<GrpcConfig>(SHARED_DI_TYPES.GrpcConfig).toConstantValue({
      ...defaultGrpcConfig,
      timeoutMs: 10_000,
    });
    container.bind(SHARED_DI_TYPES.BackendApiClient).to(BackendApiClient);

    const client = container.get<BackendApiClient>(
      SHARED_DI_TYPES.BackendApiClient,
    );
    (
      client as unknown as {
        clientPromises: Map<string, Promise<unknown>>;
      }
    ).clientPromises.set(
      "mtg_card_stock.utility.UtilityService",
      Promise.resolve({
        Waiwai: (
          _req: unknown,
          opts: { deadline: Date },
          cb: (
            err: null,
            res: { ok: boolean; code: string; data: string },
          ) => void,
        ) => {
          capturedDeadline = opts.deadline;
          cb(null, {
            ok: true,
            code: "OK",
            data: JSON.stringify({ message: "わいわい！" }),
          });
        },
      }),
    );

    const before = Date.now();
    const result = await client.waiwai();
    const after = Date.now();

    expect(result).toEqual({ message: "わいわい！" });
    expect(capturedDeadline).not.toBeNull();
    const deadlineMs = (capturedDeadline as unknown as Date).getTime();
    expect(deadlineMs).toBeGreaterThanOrEqual(before + 9000);
    expect(deadlineMs).toBeLessThanOrEqual(after + 11000);
  });

  it("並行呼び出しで Promise キャッシュが共有され、初期化失敗時はキャッシュを破棄して再試行できる", async () => {
    let shouldFail = true;
    const client = new TestableBackendApiClient(defaultGrpcConfig, {
      "mtg_card_stock.utility.UtilityService": async () => {
        if (shouldFail) {
          throw new Error("init failed");
        }
        return {
          Waiwai: (_req: unknown, _opts: unknown, cb: any) =>
            cb(null, {
              ok: true,
              code: "OK",
              data: JSON.stringify({ message: "recovered" }),
            }),
        };
      },
    });

    await expect(client.waiwai()).rejects.toThrow("init failed");

    shouldFail = false;
    const [r1, r2] = await Promise.all([client.waiwai(), client.waiwai()]);
    expect(r1).toEqual({ message: "recovered" });
    expect(r2).toEqual({ message: "recovered" });
    expect(client.initCounts.get("mtg_card_stock.utility.UtilityService")).toBe(
      2,
    );
  });

  it("setFeatureToggle は adminApiKey 未設定時に ValidationError を投げ、設定時は x-api-key メタデータを付与する", async () => {
    const clientWithoutKey = new TestableBackendApiClient(
      { ...defaultGrpcConfig, adminApiKey: "" },
      {},
    );
    await expect(
      clientWithoutKey.setFeatureToggle(1, "utility", true),
    ).rejects.toBeInstanceOf(ValidationError);

    let capturedApiKey: string | undefined;
    const clientWithKey = new TestableBackendApiClient(
      { ...defaultGrpcConfig, adminApiKey: "secret-admin-key" },
      {
        "mtg_card_stock.feature.FeatureService": {
          SetFeatureToggle: (
            _req: unknown,
            metadata: grpc.Metadata,
            _opts: unknown,
            cb: any,
          ) => {
            capturedApiKey = String(metadata.get("x-api-key")[0]);
            cb(null, {
              ok: true,
              code: "OK",
              data: JSON.stringify({ success: true }),
            });
          },
        },
      },
    );

    const ok = await clientWithKey.setFeatureToggle(1, "utility", true);
    expect(ok).toBe(true);
    expect(capturedApiKey).toBe("secret-admin-key");
  });

  it("communityCreate は ServiceType.Discord.getValue() を送信し、createCustomRole は LogicResult と AppError の双方を正しく扱う", async () => {
    let capturedIdentityPayload: any = null;
    let mode: "logic_fail" | "app_error" = "logic_fail";

    const client = new TestableBackendApiClient(defaultGrpcConfig, {
      "mtg_card_stock.identity.IdentityService": {
        CommunityCreate: (req: { data: string }, _opts: unknown, cb: any) => {
          capturedIdentityPayload = JSON.parse(req.data);
          cb(null, {
            ok: true,
            code: "OK",
            data: JSON.stringify({ id: "55" }),
          });
        },
      },
      "mtg_card_stock.auth.AuthService": {
        CreateCustomRole: (_req: unknown, _opts: unknown, cb: any) => {
          if (mode === "logic_fail") {
            cb(null, {
              ok: false,
              code: "CUSTOM_ROLE_ALREADY_EXISTS",
              data: "null",
            });
            return;
          }
          cb(null, {
            ok: false,
            code: ErrorCode.ALREADY_EXISTS,
            data: JSON.stringify({
              name: "AlreadyExistsError",
              message: "CUSTOM_ROLE_ALREADY_EXISTS",
            }),
          });
        },
      },
    });

    const id = await client.communityCreate("999000");
    expect(id).toBe(55);
    expect(capturedIdentityPayload).toEqual({
      client_type: ServiceType.Discord.getValue(),
      client_id: "999000",
    });

    const logicFail = await client.createCustomRole(55, "dup");
    expect(logicFail).toEqual({
      ok: false,
      code: "CUSTOM_ROLE_ALREADY_EXISTS",
      data: "",
    });

    mode = "app_error";
    await expect(client.createCustomRole(55, "dup")).rejects.toBeInstanceOf(
      AlreadyExistsError,
    );
  });
});
