import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TimeRange } from "../../src/domain/shared/TimeRange.js";
import { Shift } from "../../src/domain/shifts/Shift.js";
import { createPrismaClient } from "../../src/infrastructure/persistence/prismaClient.js";
import { PrismaUnitOfWork } from "../../src/infrastructure/persistence/PrismaUnitOfWork.js";
import { ApiClient, LIISA, MATTI, MIKKO } from "../api/apiClient.js";
import { createTestApp } from "../api/testApp.js";

/**
 * Tietokannan suoja päällekkäisille vuoroille (V2, V3; arkkitehtuuri.md, Kilpailutilanteet).
 * Use case ehtii aina ensin, joten suoja testataan tallentamalla ilman tarkistusta.
 */

const t = createTestApp({ now: "2027-01-04T12:00:00+02:00" });
const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const at = (time: string) => new Date(`2027-01-05T${time}:00+02:00`);
let ids: Record<"mikko" | "matti" | "liisa" | "mercedes" | "caddy", string>;

beforeAll(async () => {
  await t.resetDatabase();
  const api = new ApiClient(t);
  await api.seedStaff();
  await t.seedVehicles();
  const [mercedes, caddy] = await api.ok(MIKKO, "get", "/api/vehicles");
  ids = {
    mikko: await api.idOf(MIKKO),
    matti: await api.idOf(MATTI),
    liisa: await api.idOf(LIISA),
    mercedes: mercedes.id,
    caddy: caddy.id,
  };
});

afterAll(async () => {
  await prisma.$disconnect();
  await t.close();
});

const add = (driverId: string, vehicleId: string, start: string, end: string) =>
  new PrismaUnitOfWork(prisma).run(({ shifts }) =>
    shifts.add(
      Shift.restore({
        id: shifts.nextId(),
        driverId,
        vehicleId,
        range: TimeRange.restore({ startsAt: at(start), endsAt: at(end) }),
        info: null,
        createdById: ids.mikko,
      }),
    ),
  );

describe("shifts-taulun exclusion constraintit", () => {
  it("muuttuvat samoiksi hylkäyksiksi kuin säännön tarkistus", async () => {
    expect(await add(ids.matti, ids.mercedes, "08:00", "16:00")).toMatchObject({ ok: true });

    expect(await add(ids.liisa, ids.mercedes, "15:59", "20:00")).toMatchObject({
      error: { code: "VEHICLE_ON_SHIFT" },
    }); // spec 005 H17, V2
    expect(await add(ids.matti, ids.caddy, "15:59", "20:00")).toMatchObject({
      error: { code: "DRIVER_ON_SHIFT" },
    }); // V3
    expect(await add(ids.matti, ids.mercedes, "16:00", "20:00")).toMatchObject({ ok: true }); // V8
  });
});
