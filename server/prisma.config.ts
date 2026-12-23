import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisman komennot lukevat yhteyden .env-tiedostosta ilman dotenv-pakettia (arkkitehtuuri.md, Asetukset).
// Testikantaa varten: ENV_FILE=.env.test npx prisma migrate deploy
const envFile = process.env["ENV_FILE"] ?? ".env";
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx src/cli/seed.ts" },
  datasource: { url: process.env["DATABASE_URL"] ?? "" },
});
