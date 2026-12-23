import { SeedVehicles } from "../application/vehicles/SeedVehicles.js";
import { PrismaUnitOfWork } from "../infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "../infrastructure/persistence/prismaClient.js";
import { loadConfig } from "../infrastructure/settings/EnvSettings.js";

/** Käynnistys: `npx prisma db seed`. Luo alun autot (004 O1); palvelut lisätään speksissä 007. */
async function main(): Promise<void> {
  const { settings, server } = loadConfig();
  const prisma = createPrismaClient(server.databaseUrl);
  try {
    const result = await new SeedVehicles({
      unitOfWork: new PrismaUnitOfWork(prisma),
      settings,
    }).execute();
    if (!result.ok) throw new Error(result.error.message);
    console.log(
      result.value.created > 0
        ? `Autoja luotu: ${result.value.created}`
        : "Autoja on jo, joten niitä ei luotu.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Tuntematon virhe");
  process.exitCode = 1;
});
