import { status } from "@grpc/grpc-js";
import { ChannelId } from "@mtg-card-stock/core/entities/vo";
import { RepositoryError } from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { ChannelHandler } from "../../src/handler/implement/ChannelHandler.ts";
import type { IChannelHandler } from "../../src/handler/interfaces/IChannelHandler.ts";
import {
  HandlerTypes,
  LogicTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubChannelLogic } from "../testHelpers.ts";

// ----------------------------------------------------------------
// Factory
// ----------------------------------------------------------------

function createHandler(
  overrides: Parameters<typeof createStubChannelLogic>[0] = {},
): IChannelHandler {
  const c = new Container();
  c.bind(LogicTypes.ChannelLogic).toConstantValue(
    createStubChannelLogic(overrides),
  );
  c.bind<IChannelHandler>(HandlerTypes.ChannelHandler).to(ChannelHandler);
  return c.get<IChannelHandler>(HandlerTypes.ChannelHandler);
}

function fakeCall<T>(request: T): any {
  return { request: { data: JSON.stringify(request) } };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe("ChannelHandler", () => {
  // ============================================================
  // channelBulkCreate
  // ============================================================
  describe("channelBulkCreate", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          bulkCreate: async () => {},
        });
        const call = fakeCall({
          channels: [
            {
              client_type: 1,
              client_id: "100",
              channel_type: 0,
              community_id: 1,
            },
            {
              client_type: 1,
              client_id: "200",
              channel_type: 1,
              community_id: 1,
            },
          ],
        });
        handler.channelBulkCreate(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ success: true });
          resolve();
        });
      }));

    it("異常系: channels が配列でない → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        const call = fakeCall({ channels: "not-an-array" });
        handler.channelBulkCreate(call as never, (err) => {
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
          channels: [
            {
              client_type: 1,
              client_id: "100",
              channel_type: 0,
              community_id: 1,
            },
          ],
        });
        handler.channelBulkCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });

  // ============================================================
  // channelGetId
  // ============================================================
  describe("channelGetId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => new ChannelId(5),
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "100",
          channel_type: 0,
          community_id: 1,
        });
        handler.channelGetId(call as never, (err, res: any) => {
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
          channel_type: 0,
          community_id: 1,
        });
        handler.channelGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: null });
          resolve();
        });
      }));
  });

  // ============================================================
  // channelGetIdByCommunityIdAndClientId
  // ============================================================
  describe("channelGetIdByCommunityIdAndClientId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getIdByCommunityIdAndClientId: async () => new ChannelId(7),
        });
        const call = fakeCall({ community_id: 1, client_id: "100" });
        handler.channelGetIdByCommunityIdAndClientId(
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
        handler.channelGetIdByCommunityIdAndClientId(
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
  // channelDeleteByCommunityId
  // ============================================================
  describe("channelDeleteByCommunityId", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          deleteByCommunityId: async () => true,
        });
        const call = fakeCall({ community_id: 5 });
        handler.channelDeleteByCommunityId(call as never, (err, res: any) => {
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
        handler.channelDeleteByCommunityId(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });
});
