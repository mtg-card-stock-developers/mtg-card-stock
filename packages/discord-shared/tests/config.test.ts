import { afterEach, describe, expect, it } from "vitest";
import { resolveDiscordBotConfig } from "../src/config/index.js";

describe("resolveDiscordBotConfig", () => {
  const savedEnv = { ...process.env };

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in savedEnv)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, savedEnv);
  });

  it("優先順の環境変数フォールバック・ADMIN_API_KEY・LOG_LEVEL を解決する", async () => {
    delete process.env.DISCORD_OPERATION_BOT_TOKEN;
    process.env.DISCORD_BOT_TOKEN = "fallback-token";
    process.env.DISCORD_OPERATION_CLIENT_ID = "primary-cid";
    process.env.ADMIN_API_KEY = "my-admin-key";
    process.env.LOG_LEVEL = "debug";
    process.env.GRPC_TIMEOUT_MS = "7500";

    const resolved = await resolveDiscordBotConfig({
      defaults: {
        discord: { botToken: "", clientId: "" },
        grpc: {
          backendApiUrl: "backend-api:50051",
          useTls: false,
          timeoutMs: 10000,
          protoFileName: "utility.proto",
        },
      },
      botTokenEnvKeys: ["DISCORD_OPERATION_BOT_TOKEN", "DISCORD_BOT_TOKEN"],
      clientIdEnvKeys: ["DISCORD_OPERATION_CLIENT_ID", "DISCORD_CLIENT_ID"],
      includeAdminApiKey: true,
    });

    expect(resolved.discord).toEqual({
      botToken: "fallback-token",
      clientId: "primary-cid",
    });
    expect(resolved.grpc.adminApiKey).toBe("my-admin-key");
    expect(resolved.grpc.timeoutMs).toBe(7500);
    expect(resolved.logLevel).toBe("debug");
  });

  it("不正な LOG_LEVEL の場合は例外をスローする", async () => {
    process.env.LOG_LEVEL = "invalid_level";
    await expect(
      resolveDiscordBotConfig({
        defaults: {
          discord: { botToken: "t", clientId: "c" },
          grpc: {
            backendApiUrl: "backend-api:50051",
            useTls: false,
            timeoutMs: 10000,
            protoFileName: "utility.proto",
          },
        },
        botTokenEnvKeys: [],
        clientIdEnvKeys: [],
      }),
    ).rejects.toThrow("Invalid LOG_LEVEL");
  });
});
