import { beforeEach, describe, expect, it } from "vitest";
import type { User } from "../../src/domain/users/User.js";
import { VehicleFixture } from "./fakes/vehicleFixture.js";

/** Use case CreateVehicle: SuperAdmin lisää auton (C1, C2, C3). */

let f: VehicleFixture;
let mikko: User;
let matti: User;

beforeEach(async () => {
  f = new VehicleFixture("2027-01-05T10:00:00+02:00");
  ({ mikko, matti } = await f.seedStaff());
});

describe("CreateVehicle", () => {
  it("luo auton tilaan Käytössä ja siistii numerot", async () => {
    const result = await f.create(mikko, {
      registrationNumber: " abc-123 ",
      taxiNumber: " 13001 ",
    }); // spec 004 A2

    expect(result).toMatchObject({
      ok: true,
      value: { registrationNumber: "ABC-123", taxiNumber: "13001", seats: 8, status: "InUse" },
    });
    expect(f.uow.vehicles.all()).toHaveLength(1);
  });

  it("hylkää työntekijän kutsun", async () => {
    expect(await f.create(matti)).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 004 H1
    expect(f.uow.vehicles.all()).toHaveLength(0);
  });

  it("hylkää käytössä olevan rekisterinumeron kirjainkoosta välittämättä", async () => {
    await f.create(mikko);

    expect(await f.create(mikko, { registrationNumber: "abc-123", taxiNumber: "1" })).toMatchObject(
      { error: { code: "REGISTRATION_NUMBER_TAKEN" } },
    ); // spec 004 H6
  });

  it("hylkää käytössä olevan autonumeron", async () => {
    await f.create(mikko);

    expect(await f.create(mikko, { registrationNumber: "XYZ-1" })).toMatchObject({
      error: { code: "TAXI_NUMBER_TAKEN" },
    }); // spec 004 H12
  });

  it("hylkää virheelliset tiedot asetusten rajoilla", async () => {
    expect(await f.create(mikko, { seats: 9 })).toMatchObject({
      error: { code: "FIELD_INVALID", details: { field: "seats", min: 1, max: 8 } },
    }); // spec 004 H5
  });
});
