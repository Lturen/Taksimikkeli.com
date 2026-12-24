import { describe, expect, it } from "vitest";
import type { Shift } from "../../app/api/types";
import { placeShifts } from "../../app/components/dayLanes";
import { SHIFT } from "../support/fixtures";

/** Kalenterin aikajana: vuorojen paikat vuorokaudessa (ui.md, Kalenteri; A120). */

const shift = (id: string, startsAt: string, endsAt: string) =>
  ({ ...SHIFT, id, startsAt: `${startsAt}:00+02:00`, endsAt: `${endsAt}:00+02:00` }) as Shift;
const place = (shifts: Shift[], date = "2027-01-05") =>
  placeShifts(shifts, date).map((p) => [p.shift.id, p.start, p.end, p.lane, p.lanes]);

describe("placeShifts", () => {
  it("samanaikaiset vuorot ovat vierekkäin ja muut koko leveydellä", () => {
    const shifts = [
      shift("ilta", "2027-01-05T16:00", "2027-01-05T22:30"),
      shift("aamu-1", "2027-01-05T06:00", "2027-01-05T14:00"),
      shift("aamu-2", "2027-01-05T08:00", "2027-01-05T16:00"),
    ];

    expect(place(shifts)).toEqual([
      ["aamu-1", 360, 840, 0, 2],
      ["aamu-2", 480, 960, 1, 2],
      ["ilta", 960, 1350, 0, 1],
    ]);
  });

  it("yön yli jatkuva vuoro rajataan kummankin päivän reunaan", () => {
    const night = [shift("yö", "2027-01-05T20:00", "2027-01-06T04:00")]; // spec 005 O4

    expect(place(night)).toEqual([["yö", 1200, 1440, 0, 1]]);
    expect(place(night, "2027-01-06")).toEqual([["yö", 0, 240, 0, 1]]);
  });
});
