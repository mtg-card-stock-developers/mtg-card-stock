import "@mtg-card-stock/core/tracing/init.js";

async function bootstrap(): Promise<void> {
  const { runServiceBootstrap } = await import(
    "@mtg-card-stock/service-shared/bootstrap"
  );
  const { createContainer } = await import("./di.config.ts");

  await runServiceBootstrap({
    serviceName: "backend-api",
    createContainer,
  });
}

void bootstrap();
