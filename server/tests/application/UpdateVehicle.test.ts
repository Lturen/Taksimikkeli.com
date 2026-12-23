import { beforeEach, describe, expect, it } from "vitest";
import { UpdateVehicle } from "../../src/application/vehicles/UpdateVehicle.js";
import type { User } from "../../src/domain/users/User.js";
import type { VehicleDetails } from "../../src/domain/vehicles/Vehicle.js";
import { PROACE, VehicleFixture } from "./fakes/vehicleFixture.js";

/** Use case UpdateVehicle: SuperAdmin muokkaa auton tietoja (C1, C2, C3). */

let f: VehicleFixture;
let mikko: User;
let matti: User;

beforeEach(async () => {
  f = new VehicleFixture("2027-01-05T10:00:00+02:00");
  ({ mikko, matti } = await f.seedStaff());
});

function update(actor: User, vehicleId: string, overrides: Partial<VehicleDetails> = {}) {
  return new UpdateVehicle({ unitOfWork: f.uow, settings: f.settings }).execute({
    currentUser: f.actor(actor),
    vehicleId,
    ...PROACE,
    ...overrides,
  });
}

describe("UpdateVehicle", () => {
  it("muuttaa tiedot, eikä oma rekisterinumero aiheuta virhettä", async () => {
    const id = await f.createId(mikko);

    const result = await update(mikko, id, { name: "Proace Verso", taxiNumber: "13002", seats: 7 }); // spec 004 A3

    expect(result).toMatchObject({
      ok: true,
      value: { name: "Proace Verso", registrationNumber: "ABC-123", taxiNumber: "13002", seats: 7 },
    });
  });

  it("hylkää työntekijän kutsun", async () => {
    const id = await f.createId(mikko);

    expect(await update(matti, id, { name: "X" })).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 004 H1
  });

  it("hylkää toisen auton numerot", async () => {
    await f.createId(mikko);
    const other = await f.createId(mikko, { registrationNumber: "XYZ-1", taxiNumber: "1" });

    expect(await update(mikko, other, { taxiNumber: "1" })).toMatchObject({
      error: { code: "REGISTRATION_NUMBER_TAKEN" },
    }); // spec 004 H6
    expect(await update(mikko, other, { registrationNumber: "XYZ-1" })).toMatchObject({
      error: { code: "TAXI_NUMBER_TAKEN" },
    }); // spec 004 H12
  });

  it("hylkää tuntemattoman auton", async () => {
    expect(await update(mikko, "tuntematon")).toMatchObject({
      error: { code: "VEHICLE_NOT_FOUND" },
    }); // spec 004 H10
  });
});
