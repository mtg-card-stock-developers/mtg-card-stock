import { afterEach, describe, expect, it } from "vitest";
import {
  type LocalJsonConfig,
  loadLocalConfig,
} from "../../src/infrastructure/config/Loaders.ts";

describe("loadLocalConfig", () => {
  function mockConfig(
    serverOverrides: Partial<LocalJsonConfig["server"]> = {},
  ): LocalJsonConfig {
    return {
      server: {
        grpcPort: 50052,
        logLevel: "info",
        useTls: false,
        ...serverOverrides,
      },
    };
  }

  afterEach(() => {
    delete process.env.GRPC_PORT;
    delete process.env.LOG_LEVEL;
    delete process.env.USE_TLS;
  });

  // --- 正常系 ---

  it("should load default config", async () => {
    const config = await loadLocalConfig(mockConfig());

    expect(config.server.grpcPort).to.equal(50052);
    expect(config.server.logLevel).to.equal("info");
    expect(config.server.tlsCertPath).to.be.undefined;
    expect(config.server.tlsKeyPath).to.be.undefined;
  });

  it("should resolve environment variables when no override is passed", async () => {
    process.env.GRPC_PORT = "50099";
    process.env.LOG_LEVEL = "debug";
    process.env.USE_TLS = "true";

    const config = await loadLocalConfig();
    expect(config.server.grpcPort).to.equal(50099);
    expect(config.server.logLevel).to.equal("debug");
    expect(config.server.useTls).to.equal(true);
  });

  it("should accept valid custom grpcPort", async () => {
    const config = await loadLocalConfig(mockConfig({ grpcPort: 8080 }));
    expect(config.server.grpcPort).to.equal(8080);
  });

  it("should accept valid logLevel", async () => {
    const config = await loadLocalConfig(mockConfig({ logLevel: "debug" }));
    expect(config.server.logLevel).to.equal("debug");
  });

  // --- grpcPort 異常系 ---

  it("should throw for grpcPort = 0", async () => {
    await expect(loadLocalConfig(mockConfig({ grpcPort: 0 }))).rejects.toThrow(
      "Invalid GRPC_PORT",
    );
  });

  it("should throw for grpcPort > 65535", async () => {
    await expect(
      loadLocalConfig(mockConfig({ grpcPort: 70000 })),
    ).rejects.toThrow("Invalid GRPC_PORT");
  });

  it("should throw for non-integer grpcPort", async () => {
    await expect(
      loadLocalConfig(mockConfig({ grpcPort: 500.5 })),
    ).rejects.toThrow("Invalid GRPC_PORT");
  });

  // --- logLevel 異常系 ---

  it("should throw for invalid logLevel", async () => {
    await expect(
      loadLocalConfig(mockConfig({ logLevel: "invalid" })),
    ).rejects.toThrow("Invalid LOG_LEVEL");
  });

  // --- TLS 異常系 ---

  it("should throw when only tlsCertPath is set", async () => {
    await expect(
      loadLocalConfig(mockConfig({ tlsCertPath: "/path/to/cert" })),
    ).rejects.toThrow("tlsCertPath and tlsKeyPath must both be set");
  });

  it("should throw when only tlsKeyPath is set", async () => {
    await expect(
      loadLocalConfig(mockConfig({ tlsKeyPath: "/path/to/key" })),
    ).rejects.toThrow("tlsCertPath and tlsKeyPath must both be set");
  });

  it("should accept both TLS paths set", async () => {
    const config = await loadLocalConfig(
      mockConfig({
        tlsCertPath: "/path/to/cert",
        tlsKeyPath: "/path/to/key",
      }),
    );
    expect(config.server.tlsCertPath).to.equal("/path/to/cert");
    expect(config.server.tlsKeyPath).to.equal("/path/to/key");
  });
});
