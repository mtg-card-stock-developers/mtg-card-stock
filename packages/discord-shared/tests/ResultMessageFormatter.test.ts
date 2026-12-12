import "reflect-metadata";
import {
  AlreadyExistsError,
  LogicErrorReason,
  RepositoryError,
} from "@mtg-card-stock/core/errors";
import { describe, expect, it } from "vitest";
import {
  isDomainAppError,
  ResultMessageFormatter,
} from "../src/utils/index.js";

describe("ResultMessageFormatter", () => {
  const formatter = new ResultMessageFormatter();

  it("LogicResult の code から MESSAGES.ja.REASONS の日本語理由を解決する", () => {
    const okMsg = formatter.format(
      { ok: true, code: LogicErrorReason.CustomRole.CREATED, data: "" },
      "カスタムロールを作成しました",
      "カスタムロールの作成に失敗しました",
    );
    expect(okMsg).toBe(
      "カスタムロールを作成しました: カスタムロールを作成したよ！っ",
    );

    const failMsg = formatter.format(
      { ok: false, code: LogicErrorReason.CustomRole.ALREADY_EXISTS, data: "" },
      "カスタムロールを作成しました",
      "カスタムロールの作成に失敗しました",
    );
    expect(failMsg).toBe(
      "カスタムロールの作成に失敗しました: 同じ名前のカスタムロールが既に存在するよ！っ",
    );
  });

  it("data.reason JSON ペイロード形式にも対応する", () => {
    const msg = formatter.format(
      {
        ok: false,
        code: "ALREADY_EXISTS",
        data: JSON.stringify({
          reason: LogicErrorReason.RoleCustomRole.ALREADY_BOUND,
        }),
      },
      "操作が完了しました",
      "操作に失敗しました",
    );
    expect(msg).toBe(
      "操作に失敗しました: このロールは既にカスタムロールに紐づけられているよ！っ",
    );
  });

  it("AppError からドメイン理由メッセージを復元し、RepositoryError はインフラ例外と判定する", () => {
    const domainErr = new AlreadyExistsError(
      LogicErrorReason.CustomRole.ALREADY_EXISTS,
    );
    expect(isDomainAppError(domainErr)).toBe(true);
    expect(
      formatter.formatError(domainErr, "カスタムロールの作成に失敗しました"),
    ).toBe(
      "カスタムロールの作成に失敗しました: 同じ名前のカスタムロールが既に存在するよ！っ",
    );

    const repoErr = new RepositoryError("DB crashed");
    expect(isDomainAppError(repoErr)).toBe(false);
  });

  describe("非JSONの data 指定時のフォールバック", () => {
    it("失敗 × 既知の code: 例外を出さず code から日本語理由を解決する", () => {
      const format = () =>
        formatter.format(
          {
            ok: false,
            code: LogicErrorReason.CustomRole.ALREADY_EXISTS,
            data: "not-a-json",
          },
          "カスタムロールを作成しました",
          "カスタムロールの作成に失敗しました",
        );
      expect(format).not.toThrow();
      expect(format()).toBe(
        "カスタムロールの作成に失敗しました: 同じ名前のカスタムロールが既に存在するよ！っ",
      );
    });

    it("成功 × 既知の code: code から日本語理由を解決する", () => {
      const msg = formatter.format(
        {
          ok: true,
          code: LogicErrorReason.CustomRole.CREATED,
          data: "plain text payload",
        },
        "カスタムロールを作成しました",
        "カスタムロールの作成に失敗しました",
      );
      expect(msg).toBe(
        "カスタムロールを作成しました: カスタムロールを作成したよ！っ",
      );
    });

    it("失敗 × 未知の code: デフォルトのエラーメッセージに code を付けて返す", () => {
      const msg = formatter.format(
        { ok: false, code: "UNKNOWN_TEST_CODE", data: "{broken json" },
        "操作が完了しました",
        "操作に失敗しました",
      );
      expect(msg).toBe("操作に失敗しました: UNKNOWN_TEST_CODE");
    });

    it("成功 × 未知の code: defaultSuccessMessage をそのまま返す", () => {
      const msg = formatter.format(
        { ok: true, code: "UNKNOWN_TEST_CODE", data: "not-a-json" },
        "操作が完了しました",
        "操作に失敗しました",
      );
      expect(msg).toBe("操作が完了しました");
    });

    it.each([
      ["null", "null"],
      ["reason を持たないオブジェクト", JSON.stringify({ foo: 1 })],
    ])(
      "reason を持たない JSON (%s) でも code ベースのフォールバックになる",
      (_label, data) => {
        const msg = formatter.format(
          { ok: false, code: "UNKNOWN_TEST_CODE", data },
          "操作が完了しました",
          "操作に失敗しました",
        );
        expect(msg).toBe("操作に失敗しました: UNKNOWN_TEST_CODE");
      },
    );
  });
});
