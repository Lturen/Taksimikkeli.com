import { beforeEach, describe, expect, it } from "vitest";
import { GetCalendar } from "../../src/application/shifts/GetCalendar.js";
import { GetVehiclesOnDuty } from "../../src/application/shifts/GetVehiclesOnDuty.js";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import type { User } from "../../src/domain/users/User.js";
import { at, codeOf, valueOf } from "./fakes/contentFixture.js";
import { ShiftFixture } from "./fakes/shiftFixture.js";

/** Johdetut näkymät GetCalendar (V6–V8, C4) ja GetVehiclesOnDuty (005 A15). */

let f: ShiftFixture;

beforeEach(async () => {
  f = await ShiftFixture.start();
});

const calendar = (from: string, to: string, actor: User = f.matti) =>
  new GetCalendar(f.deps).execute({ currentUser: f.actor(actor), from, to });

describe("GetCalendar", () => {
  it("palauttaa välin leikkaavat vuorot Suomen päivien mukaan", async () => {
    // Päättyy ti klo 0.30 Suomen aikaa, eli UTC:nä vielä maanantaina.
    const id = await f.shiftId({ startsAt: at("20:00"), endsAt: at("00:30", "2027-01-05") });
    const ids = async (day: string) => valueOf(await calendar(day, day)).shifts.map((s) => s.id);

    expect(await ids("2027-01-04")).toEqual([id]);
    expect(await ids("2027-01-05")).toEqual([id]); // spec 005 A5, A12
    expect(await ids("2027-01-06")).toEqual([]);
  });

  it("keskiyöhön päättyvä vuoro ei kuulu seuraavaan päivään", async () => {
    await f.shiftId({ endsAt: at("00:00", "2027-01-05") });

    expect(valueOf(await calendar("2027-01-05", "2027-01-05")).shifts).toEqual([]); // spec 005 A12, V8
  });

  it("liput riippuvat roolista ja vuoron vaiheesta", async () => {
    await f.ongoingShiftId();
    await f.shiftId({ driverId: f.liisa.id, vehicleId: f.caddy });
    const flags = async (actor: User) =>
      valueOf(await calendar("2027-01-04", "2027-01-04", actor)).shifts.map((s) => [
        s.canEdit,
        s.canEditEndOnly,
        s.canDelete,
      ]);

    expect(await flags(f.mikko)).toEqual([
      [false, true, false],
      [true, false, true],
    ]);
    expect(await flags(f.matti)).toEqual([
      [false, false, false],
      [false, false, false],
    ]); // spec 005 A11
  });

  it("varoittaa huollosta vain tulevassa vuorossa", async () => {
    await f.ongoingShiftId();
    await f.shiftId({ startsAt: at("17:00"), endsAt: at("18:00") });
    await new SetVehicleStatus({ unitOfWork: f.uow }).execute({
      currentUser: f.actor(f.mikko),
      vehicleId: f.mercedes,
      status: "InService",
    });

    const { shifts } = valueOf(await calendar("2027-01-04", "2027-01-04"));

    expect(shifts.map((s) => s.vehicleInService)).toEqual([false, true]); // spec 005 A14, C4
  });

  it("rajaa haun asetuksen päiviin, molemmat päät mukaan lukien", async () => {
    expect(codeOf(await calendar("2027-01-01", "2027-03-03"))).toBe("OK"); // spec 005 A13
    expect(codeOf(await calendar("2027-01-01", "2027-03-04"))).toBe("CALENDAR_RANGE_TOO_LONG"); // spec 005 H18
    // Kesäaika alkaa 28.3., joten välissä on tunti vähemmän kuin 62 × 24 h.
    expect(codeOf(await calendar("2027-03-01", "2027-05-02"))).toBe("CALENDAR_RANGE_TOO_LONG");
    expect(codeOf(await calendar("2027-01-05", "2027-01-04"))).toBe("INVALID_TIME_RANGE");
  });
});

describe("GetVehiclesOnDuty", () => {
  const onDuty = async () =>
    valueOf(await new GetVehiclesOnDuty(f.deps).execute({ currentUser: f.actor(f.matti) }));

  it("näyttää kesken olevat vuorot ja huollossa olevat autot", async () => {
    const shiftId = await f.ongoingShiftId();
    await f.shiftId({ driverId: f.liisa.id, vehicleId: f.caddy });

    expect(await onDuty()).toMatchObject({
      at: at("12:00"),
      onDuty: [{ vehicle: { name: "Mercedes" }, driverName: "Matti Virtanen", shiftId }],
      inService: [],
    }); // spec 005 A15

    f.clock.set("2027-01-04T16:00:00+02:00");
    expect((await onDuty()).onDuty).toMatchObject([{ vehicle: { name: "Caddy" } }]);
  });
});
