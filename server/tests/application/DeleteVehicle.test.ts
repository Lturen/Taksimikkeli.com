import { beforeEach, describe, expect, it } from "vitest";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import type { User } from "../../src/domain/users/User.js";
import { VehicleFixture } from "./fakes/vehicleFixture.js";

/** Use case DeleteVehicle: pehmeä poisto (C1, C5). Vuorojen esto H8 ja H9 tulee speksissä 005. */

let f: VehicleFixture;
let mikko: User;
let matti: User;

beforeEach(async () => {
  f = new VehicleFixture("2027-01-05T10:00:00+02:00");
  ({ mikko, matti } = await f.seedStaff());
});

function remove(actor: User, vehicleId: string) {
  return new DeleteVehicle({ unitOfWork: f.uow, clock: f.clock }).execute({
    currentUser: f.actor(actor),
    vehicleId,
  });
}

describe("DeleteVehicle", () => {
  it("merkitsee poistetuksi ja vapauttaa numerot uudelle autolle", async () => {
    const id = await f.createId(mikko);

    expect((await remove(mikko, id)).ok).toBe(true); // spec 004 A6

    expect(f.uow.vehicles.all()[0]?.deletedAt).toEqual(f.clock.now());
    const again = await f.create(mikko); // spec 004 A9
    expect(again.ok && again.value.id !== id).toBe(true);
  });

  it("hylkää työntekijän kutsun", async () => {
    const id = await f.createId(mikko);

    expect(await remove(matti, id)).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 004 H1
    expect(f.uow.vehicles.all()[0]?.isDeleted).toBe(false);
  });

  it("hylkää jo poistetun auton", async () => {
    const id = await f.createId(mikko);
    await remove(mikko, id);

    expect(await remove(mikko, id)).toMatchObject({ error: { code: "VEHICLE_NOT_FOUND" } }); // spec 004 H10
  });
});
