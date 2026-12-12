import { afterEach, describe, expect, it } from "vitest";
import {
  type LocalJsonConfig,
  loadLocalConfig,
} from "../../src/infrastructure/config/Loaders.ts";

describe("loadLocalConfig", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, originalEnv);
  });

  function mockConfig(
    serverOverrides: Partial<LocalJsonConfig["server"]> = {},
    grpcOverrides: Partial<LocalJsonConfig["grpc"]> = {},
  ): LocalJsonConfig {
    return {
      server: {
        grpcPort: 50051,
        logLevel: "info",
        useTls: false,
        adminApiKey: "test-admin-api-key",
        ...serverOverrides,
      },
      grpc: {
        utilityServiceUrl: "utility-service:50052",
        authServiceUrl: "auth-service:50054",
        featureServiceUrl: "feature-service:50055",
        identityServiceUrl: "identity-service:50053",
        ...grpcOverrides,
      },
    };
  }

  it("should load base config properly", async () => {
    const config = await loadLocalConfig(mockConfig());

    expect(config.grpcPort).to.equal(50051);
    expect(config.utilityServiceUrl).to.equal("utility-service:50052");
    expect(config.logLevel).to.equal("info");
  });

  it("should accept valid custom GRPC_PORT", async () => {
    const config = await loadLocalConfig(mockConfig({ grpcPort: 8080 }));
    expect(config.grpcPort).to.equal(8080);
  });

  it("should accept valid LOG_LEVEL", async () => {
    const config = await loadLocalConfig(mockConfig({ logLevel: "debug" }));
    expect(config.logLevel).to.equal("debug");
  });

  it("should apply SERVICE_BASE_HOST to unset downstream service URLs while respecting explicit XXX_SERVICE_URL", async () => {
    process.env.SERVICE_BASE_HOST = "localhost";
    process.env.FEATURE_SERVICE_URL = "custom-feature:59999";

    const config = await loadLocalConfig();

    expect(config.utilityServiceUrl).toBe("localhost:50052");
    expect(config.identityServiceUrl).toBe("localhost:50053");
    expect(config.authServiceUrl).toBe("localhost:50054");
    expect(config.featureServiceUrl).toBe("custom-feature:59999");
  });

  it("should throw for GRPC_PORT = 0", async () => {
    await expect(loadLocalConfig(mockConfig({ grpcPort: 0 }))).rejects.toThrow(
      /Invalid GRPC_PORT/,
    );
  });

  it("should throw for GRPC_PORT > 65535", async () => {
    await expect(
      loadLocalConfig(mockConfig({ grpcPort: 70000 })),
    ).rejects.toThrow(/Invalid GRPC_PORT/);
  });

  it("should throw for non-numeric GRPC_PORT", async () => {
    await expect(
      loadLocalConfig(mockConfig({ grpcPort: "abc" as any })),
    ).rejects.toThrow(/Invalid GRPC_PORT/);
  });

  it("should throw for invalid LOG_LEVEL", async () => {
    await expect(
      loadLocalConfig(mockConfig({ logLevel: "invalid" as any })),
    ).rejects.toThrow(/Invalid LOG_LEVEL/);
  });
});
