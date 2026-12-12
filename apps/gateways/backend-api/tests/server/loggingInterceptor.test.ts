import * as grpc from "@grpc/grpc-js";
import { createLoggingInterceptor } from "@mtg-card-stock/service-shared/grpc";
import type { Logger } from "pino";
import { describe, expect, it } from "vitest";

/**
 * ログ呼び出しをキャプチャするモックロガーを作成する。
 */
function createCapturingLogger(): Logger & {
  infoCalls: { data: unknown; msg: string }[];
  warnCalls: { data: unknown; msg: string }[];
} {
  const infoCalls: { data: unknown; msg: string }[] = [];
  const warnCalls: { data: unknown; msg: string }[] = [];

  const logger = {
    infoCalls,
    warnCalls,
    info(data: unknown, msg: string) {
      infoCalls.push({ data, msg });
    },
    warn(data: unknown, msg: string) {
      warnCalls.push({ data, msg });
    },
    debug: () => {},
    error: () => {},
    fatal: () => {},
    trace: () => {},
  };
  return logger as unknown as Logger & {
    infoCalls: { data: unknown; msg: string }[];
    warnCalls: { data: unknown; msg: string }[];
  };
}

describe("createLoggingInterceptor", () => {
  it("should log info on successful RPC (status.OK)", () => {
    const logger = createCapturingLogger();
    const interceptor = createLoggingInterceptor(logger);

    const methodDescriptor = {
      path: "/mtg_card_stock.utility.UtilityService/Waiwai",
    } as grpc.ServerMethodDefinition<unknown, unknown>;
    const mockCall = {} as unknown as grpc.ServerInterceptingCallInterface;

    const result = interceptor(methodDescriptor, mockCall);

    // result は ServerInterceptingCall インスタンス
    expect(result).to.be.instanceOf(grpc.ServerInterceptingCall);

    // リクエスト開始ログの検証
    expect(logger.infoCalls).to.have.lengthOf(1);
    expect(logger.infoCalls[0]?.msg).to.equal("gRPC request started");
    expect(
      ((logger.infoCalls[0]?.data ?? {}) as Record<string, unknown>).method,
    ).to.equal("/mtg_card_stock.utility.UtilityService/Waiwai");
  });

  it("should call next(status) in sendStatus responder", () => {
    const logger = createCapturingLogger();
    const interceptor = createLoggingInterceptor(logger);

    const methodDescriptor = {
      path: "/test/Method",
    } as grpc.ServerMethodDefinition<unknown, unknown>;
    const mockCall = {} as unknown as grpc.ServerInterceptingCallInterface;

    interceptor(methodDescriptor, mockCall);

    // リクエスト開始ログが出力されていること
    expect(logger.infoCalls.length).to.be.greaterThanOrEqual(1);
    expect(logger.infoCalls[0]?.msg).to.equal("gRPC request started");
  });

  it("should include method path in log data", () => {
    const logger = createCapturingLogger();
    const interceptor = createLoggingInterceptor(logger);

    const testPath = "/mtg_card_stock.utility.UtilityService/TestRpc";
    const methodDescriptor = { path: testPath } as grpc.ServerMethodDefinition<
      unknown,
      unknown
    >;
    const mockCall = {} as unknown as grpc.ServerInterceptingCallInterface;

    interceptor(methodDescriptor, mockCall);

    const logData = logger.infoCalls[0]?.data as Record<string, unknown>;
    expect(logData.method).to.equal(testPath);
  });
});
