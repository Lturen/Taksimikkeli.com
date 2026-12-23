import { beforeEach, describe, expect, it } from "vitest";
import { UpdateShift } from "../../src/application/shifts/UpdateShift.js";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import type { User } from "../../src/domain/users/User.js";
import { at, codeOf, valueOf } from "./fakes/contentFixture.js";
import { ShiftFixture, type ShiftInput } from "./fakes/shiftFixture.js";

/** Use case UpdateShift: tuleva vuoro tarkistetaan kuin uusi (005 O5), kesken olevasta vain loppu (V9). */

let f: ShiftFixture;

beforeEach(async () => {
  f = await ShiftFixture.start();
});

const update = (shiftId: string, overrides: Partial<ShiftInput> = {}, actor: User = f.mikko) =>
  new UpdateShift(f.deps).execute({
    currentUser: f.actor(actor),
    shiftId,
    ...f.input(overrides),
  });

const toService = (vehicleId: string) =>
  new SetVehicleStatus({ unitOfWork: f.uow }).execute({
    currentUser: f.actor(f.mikko),
    vehicleId,
    status: "InService",
  });

describe("UpdateShift", () => {
  it("muuttaa tulevan vuoron eikä törmää itseensä", async () => {
    const id = await f.shiftId();

    const result = await update(id, { driverId: f.liisa.id, startsAt: at("15:00") }); // spec 005 A7

    expect(valueOf(result)).toMatchObject({
      driver: { name: "Liisa Laine" },
      startsAt: at("15:00"),
    });
  });

  it("siirtää vuoron huollosta toiselle autolle, mutta ei muuta sitä vaihtamatta autoa", async () => {
    const id = await f.shiftId();
    await toService(f.mercedes);

    expect(codeOf(await update(id, { endsAt: at("17:00") }))).toBe("VEHICLE_IN_SERVICE"); // spec 005 O6
    expect(codeOf(await update(id, { vehicleId: f.caddy }))).toBe("OK"); // spec 005 A14
  });

  it("kesken olevan loppua voi muuttaa, vaikka auto on huollossa tai kuljettaja poistettu", async () => {
    const id = await f.ongoingShiftId();
    await toService(f.mercedes);
    await f.deleteUser(f.matti);

    const result = await update(id, { startsAt: at("08:00"), endsAt: at("12:00") }); // spec 005 A8, O6

    expect(codeOf(result)).toBe("OK");
  });

  it("hylkää jatkon seuraavan vuoron päälle", async () => {
    const id = await f.ongoingShiftId();
    await f.shiftId({ driverId: f.liisa.id, startsAt: at("16:00"), endsAt: at("20:00") });

    expect(codeOf(await update(id, { startsAt: at("08:00"), endsAt: at("17:00") }))).toBe(
      "VEHICLE_ON_SHIFT",
    ); // spec 005 H13
  });

  it("hylkää työntekijän ja tuntemattoman vuoron", async () => {
    const id = await f.shiftId();

    expect(codeOf(await update(id, {}, f.matti))).toBe("FORBIDDEN"); // spec 005 H1
    expect(codeOf(await update("tuntematon"))).toBe("SHIFT_NOT_FOUND"); // spec 005 H19
  });
});
