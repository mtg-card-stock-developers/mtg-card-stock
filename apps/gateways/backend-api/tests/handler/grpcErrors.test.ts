import { status } from "@grpc/grpc-js";
import { toGatewayGrpcError } from "@mtg-card-stock/service-shared/grpc";
import { describe, expect, it } from "vitest";

describe("toGatewayGrpcError", () => {
  it("should pass through gRPC ServiceError status code", () => {
    const serviceError = Object.assign(new Error("upstream not found"), {
      code: status.NOT_FOUND,
    });

    const result = toGatewayGrpcError(serviceError);
    expect(result.code).to.equal(status.NOT_FOUND);
    expect(result.message).to.equal("upstream not found");
  });

  it("should pass through INTERNAL status code from upstream", () => {
    const serviceError = Object.assign(new Error("upstream internal"), {
      code: status.INTERNAL,
    });

    const result = toGatewayGrpcError(serviceError);
    expect(result.code).to.equal(status.INTERNAL);
    expect(result.message).to.equal("upstream internal");
  });

  it("should pass through UNAVAILABLE status code from upstream", () => {
    const serviceError = Object.assign(new Error("service unavailable"), {
      code: status.UNAVAILABLE,
    });

    const result = toGatewayGrpcError(serviceError);
    expect(result.code).to.equal(status.UNAVAILABLE);
    expect(result.message).to.equal("service unavailable");
  });

  it("should map generic Error to INTERNAL", () => {
    const result = toGatewayGrpcError(new Error("unexpected error"));
    expect(result.code).to.equal(status.INTERNAL);
    expect(result.message).to.equal("unexpected error");
  });

  it("should map non-Error values to INTERNAL", () => {
    const result = toGatewayGrpcError("string error");
    expect(result.code).to.equal(status.INTERNAL);
    expect(result.message).to.equal("string error");
  });

  it("should map null to INTERNAL", () => {
    const result = toGatewayGrpcError(null);
    expect(result.code).to.equal(status.INTERNAL);
    expect(result.message).to.equal("null");
  });
});
