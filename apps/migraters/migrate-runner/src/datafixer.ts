import { fileURLToPath } from "node:url";
import type { ExecuteType } from "./interface.js";
import { startCli } from "./runner.js";

const types: readonly ExecuteType[] = ["datafixer"];
const srcDir = fileURLToPath(new URL(".", import.meta.url));
startCli("datafixer", types, srcDir);
