import type { IChannelHandler } from "./IChannelHandler.ts";
import type { ICommunityHandler } from "./ICommunityHandler.ts";
import type { IMessageHandler } from "./IMessageHandler.ts";
import type { IRoleHandler } from "./IRoleHandler.ts";
import type { IUserHandler } from "./IUserHandler.ts";

/**
 * 全エンティティの gRPC ハンドラを統合するインターフェース。
 * 個別の Handler インターフェースを extends することで後方互換を維持する。
 */
export interface IIdentityHandler
  extends ICommunityHandler,
    IChannelHandler,
    IRoleHandler,
    IUserHandler,
    IMessageHandler {}
