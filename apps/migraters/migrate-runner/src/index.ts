import { fileURLToPath } from "node:url";
import "@mtg-card-stock/core/tracing";
import { ALL_EXECUTE_TYPES } from "./interface.js";
import { startCli } from "./runner.js";

const srcDir = fileURLToPath(new URL(".", import.meta.url));
startCli("migrate-runner", ALL_EXECUTE_TYPES, srcDir);
