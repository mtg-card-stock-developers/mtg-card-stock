import "@mtg-card-stock/core/tracing/init.js";
import { runBotBootstrap } from "@mtg-card-stock/discord-shared/config";

void runBotBootstrap({
  botName: "discord-operation-receiver",
  createContainer: async () => {
    const { createContainer } = await import("./di.config.js");
    return createContainer();
  },
});
