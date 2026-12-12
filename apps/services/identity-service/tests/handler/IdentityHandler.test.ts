import { status } from "@grpc/grpc-js";
import { CommunityId, MessageId } from "@mtg-card-stock/core/entities/vo";
import { RepositoryError } from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { ChannelHandler } from "../../src/handler/implement/ChannelHandler.ts";
import { CommunityHandler } from "../../src/handler/implement/CommunityHandler.ts";
import { IdentityHandler } from "../../src/handler/implement/IdentityHandler.ts";
import { MessageHandler } from "../../src/handler/implement/MessageHandler.ts";
import { RoleHandler } from "../../src/handler/implement/RoleHandler.ts";
import { UserHandler } from "../../src/handler/implement/UserHandler.ts";
import type { IIdentityHandler } from "../../src/handler/interfaces/IIdentityHandler.ts";
import {
  HandlerTypes,
  LogicTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import {
  createStubChannelLogic,
  createStubCommunityLogic,
  createStubMessageLogic,
  createStubRoleLogic,
  createStubUserLogic,
} from "../testHelpers.ts";

// ----------------------------------------------------------------
// Factory
// ----------------------------------------------------------------

function createHandler(
  overrides: {
    community?: Parameters<typeof createStubCommunityLogic>[0];
    channel?: Parameters<typeof createStubChannelLogic>[0];
    role?: Parameters<typeof createStubRoleLogic>[0];
    user?: Parameters<typeof createStubUserLogic>[0];
    message?: Parameters<typeof createStubMessageLogic>[0];
  } = {},
): IIdentityHandler {
  const c = new Container();
  c.bind(LogicTypes.CommunityLogic).toConstantValue(
    createStubCommunityLogic(overrides.community),
  );
  c.bind(LogicTypes.ChannelLogic).toConstantValue(
    createStubChannelLogic(overrides.channel),
  );
  c.bind(LogicTypes.RoleLogic).toConstantValue(
    createStubRoleLogic(overrides.role),
  );
  c.bind(LogicTypes.UserLogic).toConstantValue(
    createStubUserLogic(overrides.user),
  );
  c.bind(LogicTypes.MessageLogic).toConstantValue(
    createStubMessageLogic(overrides.message),
  );
  // Per-entity handlers
  c.bind(HandlerTypes.CommunityHandler).to(CommunityHandler);
  c.bind(HandlerTypes.ChannelHandler).to(ChannelHandler);
  c.bind(HandlerTypes.RoleHandler).to(RoleHandler);
  c.bind(HandlerTypes.UserHandler).to(UserHandler);
  c.bind(HandlerTypes.MessageHandler).to(MessageHandler);
  // Facade handler
  c.bind<IIdentityHandler>(HandlerTypes.IdentityHandler).to(IdentityHandler);
  return c.get<IIdentityHandler>(HandlerTypes.IdentityHandler);
}

// ----------------------------------------------------------------
// gRPC スタブ
// ----------------------------------------------------------------

function fakeCall<T>(request: T): any {
  return { request: { data: JSON.stringify(request) } };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe("IdentityHandler", () => {
  // ============================================================
  // communityCreate
  // ============================================================
  describe("communityCreate", () => {
    it("正常系: CommunityId を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          community: {
            create: async () => new CommunityId(42),
          },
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
          community: {
            create: async () => {
              throw new RepositoryError("DB error");
            },
          },
        });
        const call = fakeCall({ client_type: 1, client_id: "12345" });
        handler.communityCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));

    it("異常系: バリデーションエラー → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        // client_type に不正な型を渡す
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
  // communityGetId
  // ============================================================
  describe("communityGetId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          community: {
            getId: async () => new CommunityId(10),
          },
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
          community: {
            getId: async () => undefined,
          },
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
  // channelBulkCreate
  // ============================================================
  describe("channelBulkCreate", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          channel: {
            bulkCreate: async () => {},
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
  });

  // ============================================================
  // channelDeleteByCommunityId
  // ============================================================
  describe("channelDeleteByCommunityId", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          channel: {
            deleteByCommunityId: async () => true,
          },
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
          channel: {
            deleteByCommunityId: async () => {
              throw new RepositoryError("fail");
            },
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

  // ============================================================
  // messageFindOrCreate
  // ============================================================
  describe("messageFindOrCreate", () => {
    it("正常系: MessageId を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          message: {
            findOrCreate: async () => new MessageId(77),
          },
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "500",
          community_id: 1,
          user_id: 10,
          channel_id: 20,
        });
        handler.messageFindOrCreate(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: 77 });
          resolve();
        });
      }));

    it("異常系: バリデーションエラー → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        // user_id に不正な値を渡す
        const call = fakeCall({
          client_type: 1,
          client_id: "500",
          community_id: 1,
          user_id: "not_a_number",
          channel_id: 20,
        });
        handler.messageFindOrCreate(call as never, (err) => {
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
          message: {
            findOrCreate: async () => {
              throw new RepositoryError("DB error");
            },
          },
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "500",
          community_id: 1,
          user_id: 10,
          channel_id: 20,
        });
        handler.messageFindOrCreate(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });
});
