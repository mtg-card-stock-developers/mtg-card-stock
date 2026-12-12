import { describe, expect, it } from "vitest";
import { createContainer } from "../src/di.config.ts";
import {
  HandlerTypes,
  LogicTypes,
  ServerTypes,
} from "../src/infrastructure/config/DIContainerTypes.ts";

describe("createContainer", () => {
  it("should resolve GrpcServer, UtilityHandler and WaiwaiLogic", async () => {
    const container = await createContainer();

    expect(container.get(ServerTypes.GrpcServer)).toBeDefined();
    expect(container.get(HandlerTypes.UtilityHandler)).toBeDefined();
    expect(container.get(LogicTypes.WaiwaiLogic)).toBeDefined();
  });
});
