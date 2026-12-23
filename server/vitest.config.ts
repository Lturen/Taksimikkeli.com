import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

// API-testit käyttävät testikantaa (A83). Ilman node --env-file -lippua luetaan tässä.
if (existsSync(".env.test")) process.loadEnvFile(".env.test");

/**
 * Testien asetukset (arkkitehtuuri.md, Testit).
 * API-testit ajetaan peräkkäin, koska ne jakavat yhden testikannan (A83).
 */
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
  },
});
