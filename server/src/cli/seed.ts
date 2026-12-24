import { SeedServices } from "../application/services/SeedServices.js";
import { SeedVehicles } from "../application/vehicles/SeedVehicles.js";
import { PrismaUnitOfWork } from "../infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "../infrastructure/persistence/prismaClient.js";
import { loadConfig } from "../infrastructure/settings/EnvSettings.js";
import { SystemClock } from "../infrastructure/time/SystemClock.js";

/** Käynnistys: `npx prisma db seed`. Luo alun autot (004 O1) ja palvelut piilotettuina (007 O9). */
async function main(): Promise<void> {
  const { settings, server } = loadConfig();
  const prisma = createPrismaClient(server.databaseUrl);
  try {
    const deps = { unitOfWork: new PrismaUnitOfWork(prisma), clock: new SystemClock(), settings };
    report("Autoja", await new SeedVehicles(deps).execute());
    report("Palveluita", await new SeedServices(deps).execute());
  } finally {
    await prisma.$disconnect();
  }
}

function report(what: string, result: Awaited<ReturnType<SeedServices["execute"]>>): void {
  if (!result.ok) throw new Error(result.error.message);
  const { created } = result.value;
  console.log(created > 0 ? `${what} luotu: ${created}` : `${what} on jo, joten niitä ei luotu.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Tuntematon virhe");
  process.exitCode = 1;
});
