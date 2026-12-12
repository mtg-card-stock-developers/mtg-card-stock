import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Utility to load JSON configuration files synchronously.
 */
export const ConfigLoader = {
  /**
   * Loads a JSON configuration file.
   * @param basePath The base directory where the file is located.
   * @param filename The name of the JSON file (e.g., 'local.json').
   * @returns The parsed configuration object.
   * @throws {AppError} if the file is not found or cannot be parsed.
   */
  loadJson<T>(basePath: string, filename: string): T {
    const filePath = resolve(basePath, filename);

    if (!existsSync(filePath)) {
      throw new Error(`Configuration file not found at path: ${filePath}`);
    }

    try {
      const rawData = readFileSync(filePath, "utf-8");
      return JSON.parse(rawData) as T;
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      throw new Error(
        `Failed to parse configuration file ${filename}: ${errorMessage}`,
      );
    }
  },
};
