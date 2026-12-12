import { afterEach, describe, expect, it } from "vitest";
import { loadLocalConfig } from "../../src/infrastructure/config/Loaders.ts";

describe("feature-service loadLocalConfig", () => {
  afterEach(() => {
    delete process.env.GRPC_PORT;
    delete process.env.LOG_LEVEL;
    delete process.env.USE_TLS;
    delete process.env.FEATURE_DB_NAME;
  });

  it("環境変数から LOG_LEVEL, USE_TLS, FEATURE_DB_NAME を非同期解決すること", async () => {
    process.env.GRPC_PORT = "50065";
    process.env.LOG_LEVEL = "warn";
    process.env.USE_TLS = "true";
    process.env.FEATURE_DB_NAME = "custom_feature_db";

    const config = await loadLocalConfig();
    expect(config.server.grpcPort).to.equal(50065);
    expect(config.server.logLevel).to.equal("warn");
    expect(config.server.useTls).to.equal(true);
    expect(config.database.database).to.equal("custom_feature_db");
  });
});
