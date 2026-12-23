import { beforeEach, describe, expect, it } from "vitest";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import { at, codeOf, valueOf } from "./fakes/contentFixture.js";
import { ShiftFixture } from "./fakes/shiftFixture.js";

/** Use case CreateShift: oikeus (V5), päällekkäisyys (V2, V3) ja viittaukset (V4). */

let f: ShiftFixture;

beforeEach(async () => {
  f = await ShiftFixture.start();
});

describe("CreateShift", () => {
  it("tallentaa vuoron, ja luojaksi tulee kutsuja", async () => {
    const shift = valueOf(await f.createShift({ info: "Kela-ajo" })); // spec 005 A1

    expect(shift).toMatchObject({
      driver: { id: f.matti.id, name: "Matti Virtanen" },
      vehicle: { id: f.mercedes, name: "Mercedes", status: "InUse", isDeleted: false },
      createdByName: "Mikko",
      info: "Kela-ajo",
      canEdit: true,
      canDelete: true,
    });
    expect(f.uow.shifts.all()).toHaveLength(1);
  });

  it("hyväksyy SuperAdminin kuljettajaksi", async () => {
    expect(codeOf(await f.createShift({ driverId: f.mikko.id }))).toBe("OK"); // spec 005 A2, A36
  });

  it("hyväksyy toisen kuljettajan toisella autolla ja vuoronvaihdon", async () => {
    await f.createShift();

    expect(codeOf(await f.createShift({ driverId: f.liisa.id, vehicleId: f.caddy }))).toBe("OK"); // spec 005 A3
    expect(
      codeOf(
        await f.createShift({ driverId: f.liisa.id, startsAt: at("18:00"), endsAt: at("20:00") }),
      ),
    ).toBe("OK"); // spec 005 A4, V8
  });

  it("hylkää työntekijän kutsun", async () => {
    expect(codeOf(await f.createShift({}, f.matti))).toBe("FORBIDDEN"); // spec 005 H1, V5
    expect(f.uow.shifts.all()).toEqual([]);
  });

  it("hylkää saman auton ja saman kuljettajan päällekkäin", async () => {
    await f.createShift();

    expect(codeOf(await f.createShift({ driverId: f.liisa.id }))).toBe("VEHICLE_ON_SHIFT"); // spec 005 H3, V2
    expect(codeOf(await f.createShift({ vehicleId: f.caddy }))).toBe("DRIVER_ON_SHIFT"); // spec 005 H4, V3
    expect(f.uow.shifts.all()).toHaveLength(1);
  });

  it("hylkää puuttuvan ja poistetun kuljettajan ja auton", async () => {
    await f.deleteUser(f.liisa);

    for (const [field, overrides] of [
      ["driverId", { driverId: f.liisa.id }],
      ["driverId", { driverId: "tuntematon" }],
      ["vehicleId", { vehicleId: "tuntematon" }],
    ] as const) {
      expect(await f.createShift(overrides)).toMatchObject({
        error: { code: "REFERENCE_NOT_FOUND", details: { field } },
      }); // spec 005 H8, V4
    }
  });

  it("hylkää huollossa olevan auton", async () => {
    await new SetVehicleStatus({ unitOfWork: f.uow }).execute({
      currentUser: f.actor(f.mikko),
      vehicleId: f.caddy,
      status: "InService",
    });

    expect(codeOf(await f.createShift({ vehicleId: f.caddy }))).toBe("VEHICLE_IN_SERVICE"); // spec 005 H9, V4
  });

  it("enimmäiskesto tulee asetuksista", async () => {
    const strict = await ShiftFixture.start({ shiftMaxHours: 3 });

    expect(codeOf(await f.createShift())).toBe("OK");
    expect(codeOf(await strict.createShift())).toBe("SHIFT_TOO_LONG"); // asetustesti, kielto 7
  });
});
