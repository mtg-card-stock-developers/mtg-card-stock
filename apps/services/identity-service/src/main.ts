import "@mtg-card-stock/core/tracing";
import { runServiceBootstrap } from "@mtg-card-stock/service-shared/bootstrap";
import { createContainer } from "./di.config.ts";

void runServiceBootstrap({
  serviceName: "identity-service",
  createContainer,
});
