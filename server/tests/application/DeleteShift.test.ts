import { beforeEach, describe, expect, it } from "vitest";
import { DeleteShift } from "../../src/application/shifts/DeleteShift.js";
import { DeleteEmployee } from "../../src/application/users/DeleteEmployee.js";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import type { User } from "../../src/domain/users/User.js";
import { at, codeOf } from "./fakes/contentFixture.js";
import { ShiftFixture } from "./fakes/shiftFixture.js";

/** Use case DeleteShift (V5, V9) sekä työntekijän ja auton poisto, kun vuoroja on (K8, C5). */

let f: ShiftFixture;

beforeEach(async () => {
  f = await ShiftFixture.start();
});

const remove = (shiftId: string, actor: User = f.mikko) =>
  new DeleteShift(f.deps).execute({ currentUser: f.actor(actor), shiftId });

describe("DeleteShift", () => {
  it("poistaa tulevan vuoron", async () => {
    const id = await f.shiftId();

    expect(codeOf(await remove(id))).toBe("OK"); // spec 005 A10
    expect(f.uow.shifts.all()).toEqual([]);
  });

  it("hylkää työntekijän, alkaneen, päättyneen ja tuntemattoman", async () => {
    const id = await f.ongoingShiftId();

    expect(codeOf(await remove(id, f.matti))).toBe("FORBIDDEN"); // spec 005 H1
    expect(codeOf(await remove(id))).toBe("SHIFT_ALREADY_STARTED"); // spec 005 H15
    f.clock.set("2027-01-04T16:00:00+02:00");
    expect(codeOf(await remove(id))).toBe("SHIFT_ENDED"); // spec 005 H16
    expect(codeOf(await remove("tuntematon"))).toBe("SHIFT_NOT_FOUND"); // spec 005 H19
    expect(f.uow.shifts.all()).toHaveLength(1);
  });
});

describe("DeleteEmployee, kun työntekijällä on vuoroja", () => {
  it("poistaa vain tämän työntekijän tulevat vuorot", async () => {
    const ongoing = await f.ongoingShiftId();
    await f.shiftId({ startsAt: at("17:00"), endsAt: at("18:00") });
    const other = await f.shiftId({ driverId: f.liisa.id, vehicleId: f.caddy });

    const result = await new DeleteEmployee(f.deps).execute({
      currentUser: f.actor(f.mikko),
      userId: f.matti.id,
    }); // spec 003 A3, A10, K8

    expect(codeOf(result)).toBe("OK");
    expect(f.uow.shifts.all().map((s) => s.id)).toEqual([ongoing, other]);
  });
});

describe("DeleteVehicle, kun autolla on vuoroja", () => {
  const removeVehicle = () =>
    new DeleteVehicle(f.deps).execute({ currentUser: f.actor(f.mikko), vehicleId: f.mercedes });

  it("hylkää tulevan ja kesken olevan vuoron, sallii päättyneen", async () => {
    const upcoming = await f.shiftId();
    expect(codeOf(await removeVehicle())).toBe("VEHICLE_HAS_UPCOMING_SHIFTS"); // spec 004 H8, C5

    await remove(upcoming);
    await f.ongoingShiftId();
    expect(codeOf(await removeVehicle())).toBe("VEHICLE_HAS_ACTIVE_SHIFT"); // spec 004 H9

    f.clock.set("2027-01-04T16:00:00+02:00");
    expect(codeOf(await removeVehicle())).toBe("OK"); // spec 004 A6
    expect(f.uow.shifts.all()).toHaveLength(1);
  });
});
