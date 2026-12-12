import { status } from "@grpc/grpc-js";
import { MessageId } from "@mtg-card-stock/core/entities/vo";
import { NotFoundError, RepositoryError } from "@mtg-card-stock/core/errors";
import { Container } from "inversify";
import { describe, expect, it } from "vitest";
import { MessageHandler } from "../../src/handler/implement/MessageHandler.ts";
import type { IMessageHandler } from "../../src/handler/interfaces/IMessageHandler.ts";
import {
  HandlerTypes,
  LogicTypes,
} from "../../src/infrastructure/config/DIContainerTypes.ts";
import { createStubMessageLogic } from "../testHelpers.ts";

// ----------------------------------------------------------------
// Factory
// ----------------------------------------------------------------

function createHandler(
  overrides: Parameters<typeof createStubMessageLogic>[0] = {},
): IMessageHandler {
  const c = new Container();
  c.bind(LogicTypes.MessageLogic).toConstantValue(
    createStubMessageLogic(overrides),
  );
  c.bind<IMessageHandler>(HandlerTypes.MessageHandler).to(MessageHandler);
  return c.get<IMessageHandler>(HandlerTypes.MessageHandler);
}

function fakeCall<T>(request: T): any {
  return { request: { data: JSON.stringify(request) } };
}

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------

describe("MessageHandler", () => {
  // ============================================================
  // messageBulkCreate
  // ============================================================
  describe("messageBulkCreate", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          bulkCreate: async () => {},
        });
        const call = fakeCall({
          messages: [
            {
              client_type: 1,
              client_id: "100",
              community_id: 1,
              user_id: 10,
              channel_id: 20,
            },
            {
              client_type: 1,
              client_id: "200",
              community_id: 1,
              user_id: 10,
              channel_id: 20,
            },
          ],
        });
        handler.messageBulkCreate(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ success: true });
          resolve();
        });
      }));

    it("異常系: messages が配列でない → INVALID_ARGUMENT", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler();
        const call = fakeCall({ messages: "not-an-array" });
        handler.messageBulkCreate(call as never, (err) => {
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
          messages: [
            {
              client_type: 1,
              client_id: "100",
              community_id: 1,
              user_id: 10,
              channel_id: 20,
            },
          ],
        });
        handler.messageBulkCreate(call as never, (err) => {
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
          findOrCreate: async () => new MessageId(77),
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
          findOrCreate: async () => {
            throw new RepositoryError("DB error");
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

  // ============================================================
  // messageGetId
  // ============================================================
  describe("messageGetId", () => {
    it("正常系: ID が見つかる", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => new MessageId(33),
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "500",
          community_id: 1,
          user_id: 10,
          channel_id: 20,
        });
        handler.messageGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: 33 });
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
          client_id: "500",
          community_id: 1,
          user_id: 10,
          channel_id: 20,
        });
        handler.messageGetId(call as never, (err, res: any) => {
          if (res?.data) res = JSON.parse(res.data);
          expect(err).to.be.null;
          expect(res).to.deep.equal({ id: null });
          resolve();
        });
      }));
  });

  // ============================================================
  // messageDeleteByCommunityId
  // ============================================================
  describe("messageDeleteByCommunityId", () => {
    it("正常系: success を返す", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          deleteByCommunityId: async () => true,
        });
        const call = fakeCall({ community_id: 5 });
        handler.messageDeleteByCommunityId(call as never, (err, res: any) => {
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
        handler.messageDeleteByCommunityId(call as never, (err) => {
          expect(err).to.not.be.null;
          expect((err as { code: number }).code).to.equal(status.INTERNAL);
          resolve();
        });
      }));
  });

  // ============================================================
  // H-4 エラーモデル検証
  // ============================================================
  describe("H-4: NotFoundError → NOT_FOUND", () => {
    it("NotFoundError → NOT_FOUND", () =>
      new Promise<void>((resolve, _reject) => {
        const handler = createHandler({
          getId: async () => {
            throw new NotFoundError("not found");
          },
        });
        const call = fakeCall({
          client_type: 1,
          client_id: "500",
          community_id: 1,
          user_id: 10,
          channel_id: 20,
        });
        handler.messageGetId(call as never, (err, res: any) => {
          expect(err).to.be.null;
          expect(res.ok).to.be.false;
          expect(res.code).to.equal("E0003");
          resolve();
        });
      }));
  });
});
