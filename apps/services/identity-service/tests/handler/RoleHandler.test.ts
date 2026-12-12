import { status } from "@grpc/grpc-js";
import { RoleId } from "@mtg-card-stock/core/entities/vo";
import { RepositoryError } from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { RoleHandler } from "../../src/handler/implement/RoleHandler.ts";
import type { IRoleHandler } from "../../src/handler/interfaces/IRoleHandler.ts";
import {
  HandlerTypes,
  LogicTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubRoleLogic } from "../testHelpers.ts";

// ----------------------------------------------------------------
// Factory
// ----------------------------------------------------------------

function createHandler(
  overrides: Parameters<typeof createStubRoleLogic>[0] = {},
): IRoleHandler {
  const c = new Container();
  c.bind(LogicTypes.RoleLogic).toConstantValue(createStubRoleLogic(overrides));
  c.bind<IRoleHandler>(HandlerTypes.RoleHandler).to(RoleHandler);
  return c.get<IRoleHandler>(HandlerTypes.RoleHandler);
}

function fakeCall<T>(request: T): any {
  return { request: { data: JSON.stringify(request) } };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe("RoleHandler", () => {
  // ============================================================
  // roleBulkCreate
  // ============================================================
  describe("roleBulkCreate", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          bulkCreate: async () => {},
        });
        const call = fakeCall({
          roles: [
            { client_type: 1, client_id: "100", community_id: 1 },
            { client_type: 1, client_id: "200", community_id: 1 },
          ],
        });
        handler.roleBulkCreate(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ success: true });
          resolve();
        });
      }));

    it("異常系: roles が配列でない → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        const call = fakeCall({ roles: "not-an-array" });
        handler.roleBulkCreate(call as never, (err) => {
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
          roles: [{ client_type: 1, client_id: "100", community_id: 1 }],
        });
        handler.roleBulkCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });

  // ============================================================
  // roleGetId
  // ============================================================
  describe("roleGetId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => new RoleId(5),
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "100",
          community_id: 1,
        });
        handler.roleGetId(call as never, (err, res: any) => {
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
          community_id: 1,
        });
        handler.roleGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: null });
          resolve();
        });
      }));
  });

  // ============================================================
  // roleGetIdByCommunityIdAndClientId
  // ============================================================
  describe("roleGetIdByCommunityIdAndClientId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getIdByCommunityIdAndClientId: async () => new RoleId(7),
        });
        const call = fakeCall({ community_id: 1, client_id: "100" });
        handler.roleGetIdByCommunityIdAndClientId(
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
        handler.roleGetIdByCommunityIdAndClientId(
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
  // roleDeleteByCommunityId
  // ============================================================
  describe("roleDeleteByCommunityId", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          deleteByCommunityId: async () => true,
        });
        const call = fakeCall({ community_id: 5 });
        handler.roleDeleteByCommunityId(call as never, (err, res: any) => {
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
        handler.roleDeleteByCommunityId(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });
});
