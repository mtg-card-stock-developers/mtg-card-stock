import { status } from "@grpc/grpc-js";
import { UserId } from "@mtg-card-stock/core/entities/vo";
import { RepositoryError } from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { UserHandler } from "../../src/handler/implement/UserHandler.ts";
import type { IUserHandler } from "../../src/handler/interfaces/IUserHandler.ts";
import {
  HandlerTypes,
  LogicTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubUserLogic } from "../testHelpers.ts";

// ----------------------------------------------------------------
// Factory
// ----------------------------------------------------------------

function createHandler(
  overrides: Parameters<typeof createStubUserLogic>[0] = {},
): IUserHandler {
  const c = new Container();
  c.bind(LogicTypes.UserLogic).toConstantValue(createStubUserLogic(overrides));
  c.bind<IUserHandler>(HandlerTypes.UserHandler).to(UserHandler);
  return c.get<IUserHandler>(HandlerTypes.UserHandler);
}

function fakeCall<T>(request: T): any {
  return { request: { data: JSON.stringify(request) } };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe("UserHandler", () => {
  // ============================================================
  // userBulkCreate
  // ============================================================
  describe("userBulkCreate", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          bulkCreate: async () => {},
        });
        const call = fakeCall({
          users: [
            { client_type: 1, client_id: "100", user_type: 0, community_id: 1 },
            { client_type: 1, client_id: "200", user_type: 0, community_id: 1 },
          ],
        });
        handler.userBulkCreate(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ success: true });
          resolve();
        });
      }));

    it("異常系: users が配列でない → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        const call = fakeCall({ users: "not-an-array" });
        handler.userBulkCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(
            status.INVALID_ARGUMENT,
          );
          resolve();
        });
      }));

    it("異常系: RepositoryError → INTERNAL", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          bulkCreate: async () => {
            throw new RepositoryError("DB error");
          },
        });
        const call = fakeCall({
          users: [
            { client_type: 1, client_id: "100", user_type: 0, community_id: 1 },
          ],
        });
        handler.userBulkCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });

  // ============================================================
  // userGetId
  // ============================================================
  describe("userGetId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => new UserId(5),
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "100",
          user_type: 0,
          community_id: 1,
        });
        handler.userGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: 5 });
          resolve();
        });
      }));

    it("正常系: 見つからない場合 null を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => undefined,
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "100",
          user_type: 0,
          community_id: 1,
        });
        handler.userGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: null });
          resolve();
        });
      }));

    it("異常系: バリデーションエラー → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        const call = fakeCall({
          client_type: "bad",
          client_id: "100",
          user_type: 0,
          community_id: 1,
        });
        handler.userGetId(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(
            status.INVALID_ARGUMENT,
          );
          resolve();
        });
      }));
  });

  // ============================================================
  // userGetIdByCommunityIdAndClientId
  // ============================================================
  describe("userGetIdByCommunityIdAndClientId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getIdByCommunityIdAndClientId: async () => new UserId(7),
        });
        const call = fakeCall({ community_id: 1, client_id: "100" });
        handler.userGetIdByCommunityIdAndClientId(
          call as never,
          (err, res: any) => {
            if (res?.data) res = JSON.parse(res.data);
            expect(err).to.be.null;
            expect(res).to.deep.equal({ id: 7 });
            resolve();
          },
        );
      }));

    it("正常系: 見つからない場合 null を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getIdByCommunityIdAndClientId: async () => undefined,
        });
        const call = fakeCall({ community_id: 1, client_id: "100" });
        handler.userGetIdByCommunityIdAndClientId(
          call as never,
          (err, res: any) => {
            if (res?.data) res = JSON.parse(res.data);
            expect(err).to.be.null;
            expect(res).to.deep.equal({ id: null });
            resolve();
          },
        );
      }));
  });

  // ============================================================
  // userDeleteByCommunityId
  // ============================================================
  describe("userDeleteByCommunityId", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          deleteByCommunityId: async () => true,
        });
        const call = fakeCall({ community_id: 5 });
        handler.userDeleteByCommunityId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ success: true });
          resolve();
        });
      }));

    it("異常系: RepositoryError → INTERNAL", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          deleteByCommunityId: async () => {
            throw new RepositoryError("fail");
          },
        });
        const call = fakeCall({ community_id: 5 });
        handler.userDeleteByCommunityId(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });
});
