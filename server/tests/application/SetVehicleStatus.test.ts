import { beforeEach, describe, expect, it } from "vitest";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import type { User } from "../../src/domain/users/User.js";
import { VehicleFixture } from "./fakes/vehicleFixture.js";

/** Use case SetVehicleStatus: auto huoltoon ja takaisin (C1, C4). */

let f: VehicleFixture;
let mikko: User;
let matti: User;

beforeEach(async () => {
  f = new VehicleFixture("2027-01-05T10:00:00+02:00");
  ({ mikko, matti } = await f.seedStaff());
});

function setStatus(actor: User, vehicleId: string, status: "InUse" | "InService") {
  return new SetVehicleStatus({ unitOfWork: f.uow }).execute({
    currentUser: f.actor(actor),
    vehicleId,
    status,
  });
}

describe("SetVehicleStatus", () => {
  it("siirtää auton huoltoon ja takaisin käyttöön", async () => {
    const id = await f.createId(mikko);

    expect(await setStatus(mikko, id, "InService")).toMatchObject({
      value: { status: "InService" },
    }); // spec 004 A4
    expect(await setStatus(mikko, id, "InUse")).toMatchObject({ value: { status: "InUse" } }); // spec 004 A5
  });

  it("hylkää työntekijän kutsun ja tuntemattoman auton", async () => {
    const id = await f.createId(mikko);

    expect(await setStatus(matti, id, "InService")).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 004 H1
    expect(await setStatus(mikko, "tuntematon", "InService")).toMatchObject({
      error: { code: "VEHICLE_NOT_FOUND" },
    }); // spec 004 H10
  });
});
