import { status } from "@grpc/grpc-js";
import {
  CommunityClientId,
  CommunityId,
} from "@mtg-card-stock/core/entities/vo";
import {
  AlreadyExistsError,
  NotFoundError,
  RepositoryError,
} from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { CommunityHandler } from "../../src/handler/implement/CommunityHandler.ts";
import type { ICommunityHandler } from "../../src/handler/interfaces/ICommunityHandler.ts";
import {
  HandlerTypes,
  LogicTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubCommunityLogic } from "../testHelpers.ts";

// ----------------------------------------------------------------
// Factory
// ----------------------------------------------------------------

function createHandler(
  overrides: Parameters<typeof createStubCommunityLogic>[0] = {},
): ICommunityHandler {
  const c = new Container();
  c.bind(LogicTypes.CommunityLogic).toConstantValue(
    createStubCommunityLogic(overrides),
  );
  c.bind<ICommunityHandler>(HandlerTypes.CommunityHandler).to(CommunityHandler);
  return c.get<ICommunityHandler>(HandlerTypes.CommunityHandler);
}

function fakeCall<T>(request: T): any {
  return { request: { data: JSON.stringify(request) } };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe("CommunityHandler", () => {
  // ============================================================
  // communityCreate
  // ============================================================
  describe("communityCreate", () => {
    it("正常系: CommunityId を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          create: async () => new CommunityId(42),
        });
        const call = fakeCall({ client_type: 1, client_id: "12345" });
        handler.communityCreate(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: 42 });
          resolve();
        });
      }));

    it("異常系: RepositoryError → INTERNAL", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          create: async () => {
            throw new RepositoryError("DB error");
          },
        });
        const call = fakeCall({ client_type: 1, client_id: "12345" });
        handler.communityCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));

    it("異常系: client_type が不正 → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        const call = fakeCall({ client_type: "bad", client_id: "12345" });
        handler.communityCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(
            status.INVALID_ARGUMENT,
          );
          resolve();
        });
      }));
  });

  // ============================================================
  // communityDelete
  // ============================================================
  describe("communityDelete", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          delete: async () => true,
        });
        const call = fakeCall({ client_type: 1, client_id: "999" });
        handler.communityDelete(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ success: true });
          resolve();
        });
      }));

    it("異常系: RepositoryError → INTERNAL", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          delete: async () => {
            throw new RepositoryError("fail");
          },
        });
        const call = fakeCall({ client_type: 1, client_id: "999" });
        handler.communityDelete(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });

  // ============================================================
  // communityGetId
  // ============================================================
  describe("communityGetId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => new CommunityId(10),
        });
        const call = fakeCall({ client_type: 1, client_id: "999" });
        handler.communityGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: 10 });
          resolve();
        });
      }));

    it("正常系: 見つからない場合 null を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => undefined,
        });
        const call = fakeCall({ client_type: 1, client_id: "999" });
        handler.communityGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: null });
          resolve();
        });
      }));
  });

  // ============================================================
  // communityFindClientIdsNotIn (H-3 対応: 配列返却)
  // ============================================================
  describe("communityFindClientIdsNotIn", () => {
    it("正常系: 複数の client_id を配列で返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          findClientIdsNotIn: async () => [
            new CommunityClientId(BigInt(100)),
            new CommunityClientId(BigInt(200)),
            new CommunityClientId(BigInt(300)),
          ],
        });
        const call = fakeCall({ client_type: 1, client_id: "50" });
        handler.communityFindClientIdsNotIn(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ client_ids: ["100", "200", "300"] });
          resolve();
        });
      }));

    it("正常系: 結果が空の場合は空配列を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          findClientIdsNotIn: async () => [],
        });
        const call = fakeCall({ client_type: 1, client_id: "50" });
        handler.communityFindClientIdsNotIn(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ client_ids: [] });
          resolve();
        });
      }));

    it("異常系: RepositoryError → INTERNAL", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          findClientIdsNotIn: async () => {
            throw new RepositoryError("fail");
          },
        });
        const call = fakeCall({ client_type: 1, client_id: "50" });
        handler.communityFindClientIdsNotIn(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });

  // ============================================================
  // H-4 エラーモデル検証
  // ============================================================
  describe("H-4: エラーモデル", () => {
    it("NotFoundError → NOT_FOUND", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => {
            throw new NotFoundError("not found");
          },
        });
        const call = fakeCall({ client_type: 1, client_id: "999" });
        handler.communityGetId(call as never, (err, res: any) => {
          expect(err).to.be.null;
          expect(res.ok).to.be.false;
          expect(res.code).to.equal("E0003");
          resolve();
        });
      }));

    it("AlreadyExistsError → ALREADY_EXISTS", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          create: async () => {
            throw new AlreadyExistsError("already exists");
          },
        });
        const call = fakeCall({ client_type: 1, client_id: "12345" });
        handler.communityCreate(call as never, (err, res: any) => {
          expect(err).to.be.null;
          expect(res.ok).to.be.false;
          expect(res.code).to.equal("E0004");
          resolve();
        });
      }));
  });
});
