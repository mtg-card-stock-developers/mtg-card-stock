import { beforeEach, describe, expect, it } from "vitest";
import { WaiwaiLogic } from "../../src/logic/implement/WaiwaiLogic.ts";

describe("WaiwaiLogic", () => {
  let logic: WaiwaiLogic;

  beforeEach(() => {
    logic = new WaiwaiLogic();
  });

  describe("execute()", () => {
    it("should return 'waiwai'", () => {
      const result = logic.execute();
      expect(result).to.deep.equal({ message: "waiwai" });
    });

    it("should return a string", () => {
      const result = logic.execute();
      expect(result).to.have.property("message").that.is.a("string");
    });
  });
});
