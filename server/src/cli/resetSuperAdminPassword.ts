import { createHash } from "node:crypto";
import { ResetSuperAdminPassword } from "../application/users/ResetSuperAdminPassword.js";
import { PrismaUnitOfWork } from "../infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "../infrastructure/persistence/prismaClient.js";
import { BcryptPasswordHasher } from "../infrastructure/security/BcryptPasswordHasher.js";
import { ConfigError, loadConfig } from "../infrastructure/settings/EnvSettings.js";
import { SystemClock } from "../infrastructure/time/SystemClock.js";
import { runResetSuperAdminPassword } from "./resetSuperAdminPasswordCommand.js";
import { TerminalPrompt } from "./terminalPrompt.js";

/** Käynnistys: `npm run reset-superadmin-password`. Vaihtaa SuperAdminin unohtuneen salasanan (K11). */
async function main(): Promise<number> {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      return 1;
    }
    throw error;
  }

  const prisma = createPrismaClient(config.server.databaseUrl);
  try {
    return await runResetSuperAdminPassword({
      prompt: new TerminalPrompt(),
      output: { info: (m) => console.log(m), error: (m) => console.error(m) },
      resetSuperAdminPassword: new ResetSuperAdminPassword({
        unitOfWork: new PrismaUnitOfWork(prisma),
        passwordHasher: new BcryptPasswordHasher(config.server.bcryptCost),
        clock: new SystemClock(),
        settings: config.settings,
      }),
      settings: config.settings,
      hashPassword: (plain) => createHash("sha256").update(plain, "utf8").digest("hex"),
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : "Tuntematon virhe");
    process.exit(1);
  },
);
