import { describe, expect, it } from "vitest";
import {
  AlreadyExistsError,
  AppError,
  ErrorCode,
  ExternalServiceError,
  fail,
  NotFoundError,
  ok,
  PermissionDeniedError,
  RepositoryError,
  ValidationError,
} from "../entities/errors/index.js";

describe("@mtg-card-stock/core/errors", () => {
  it("RepositoryError は ErrorCode.INTERNAL_ERROR を持ち AppError を継承する", () => {
    const cause = new Error("mysql connection lost");
    const err = new RepositoryError("db failed", cause);
    expect(err).toBeInstanceOf(AppError);
    expect(err).toBeInstanceOf(RepositoryError);
    expect(err.name).toBe("RepositoryError");
    expect(err.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(err.cause).toBe(cause);
  });

  it("ドメイン例外群は RepositoryError ではなく AppError を直接継承する", () => {
    const validation = new ValidationError("invalid");
    const notFound = new NotFoundError("missing");
    const alreadyExists = new AlreadyExistsError("duplicate");
    const denied = new PermissionDeniedError("denied");
    const external = new ExternalServiceError("external service down");

    for (const err of [validation, notFound, alreadyExists, denied, external]) {
      expect(err).toBeInstanceOf(AppError);
      expect(err).not.toBeInstanceOf(RepositoryError);
    }

    expect(validation.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(notFound.code).toBe(ErrorCode.NOT_FOUND);
    expect(alreadyExists.code).toBe(ErrorCode.ALREADY_EXISTS);
    expect(denied.code).toBe(ErrorCode.PERMISSION_DENIED);
    expect(external.code).toBe(ErrorCode.API_UNAVAILABLE);
  });

  it("ok() / fail() が LogicResult を生成する", () => {
    expect(ok("DONE")).toEqual({ ok: true, code: "DONE" });
    expect(ok("DONE", { id: 1 })).toEqual({
      ok: true,
      code: "DONE",
      data: { id: 1 },
    });
    expect(fail("ERR")).toEqual({ ok: false, code: "ERR" });
  });
});
