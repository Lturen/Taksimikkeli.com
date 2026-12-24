import { PurgeOldRideOrders } from "../application/rideOrders/PurgeOldRideOrders.js";
import { PrismaUnitOfWork } from "../infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "../infrastructure/persistence/prismaClient.js";
import { loadConfig } from "../infrastructure/settings/EnvSettings.js";
import { SystemClock } from "../infrastructure/time/SystemClock.js";
import { ZonedLocalTime } from "../infrastructure/time/ZonedLocalTime.js";

/** Käynnistys: `npm run purge:ride-orders`, jonka cron ajaa kerran vuorokaudessa (R10, kielto 12). */
async function main(): Promise<void> {
  const { settings, server } = loadConfig();
  const prisma = createPrismaClient(server.databaseUrl);
  try {
    const result = await new PurgeOldRideOrders({
      unitOfWork: new PrismaUnitOfWork(prisma),
      clock: new SystemClock(),
      settings,
      localTime: new ZonedLocalTime(server.timeZone),
    }).execute();
    if (!result.ok) throw new Error(result.error.message);
    console.log(`Vanhoja kyytitilauksia poistettu: ${result.value.deleted}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Tuntematon virhe");
  process.exitCode = 1;
});
