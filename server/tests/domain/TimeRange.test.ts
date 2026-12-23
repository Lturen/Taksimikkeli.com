import { describe, expect, it } from "vitest";
import { TimeRange } from "../../src/domain/shared/TimeRange.js";

/** Arvo TimeRange: järjestys ja kesto (V1) sekä päällekkäisyys (V8). */

const at = (time: string, date = "2027-01-05"): Date => new Date(`${date}T${time}:00+02:00`);

function range(start: Date, end: Date): TimeRange {
  const result = TimeRange.create({ startsAt: start, endsAt: end });
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("TimeRange.create", () => {
  it("säilyttää alun ja lopun", () => {
    const created = range(at("08:00"), at("16:00"));

    expect([created.startsAt, created.endsAt]).toEqual([at("08:00"), at("16:00")]);
  });

  it.each(["08:00", "07:59"])("hylkää lopun %s, kun alku on 08:00", (end) => {
    const result = TimeRange.create({ startsAt: at("08:00"), endsAt: at(end) }); // spec 005 H5

    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_TIME_RANGE" } });
  });

  it("hyväksyy tasan enimmäiskeston ja hylkää minuutin yli", () => {
    const create = (endsAt: Date, maxHours: number) =>
      TimeRange.create({ startsAt: at("08:00"), endsAt }, { maxHours });

    expect(create(at("08:00", "2027-01-06"), 24).ok).toBe(true); // spec 005 A6
    expect(create(at("08:01", "2027-01-06"), 24)).toMatchObject({
      error: { code: "SHIFT_TOO_LONG" },
    }); // spec 005 H6
    expect(create(at("18:00"), 10).ok).toBe(true); // asetustesti, kielto 7
    expect(create(at("18:01"), 10)).toMatchObject({ error: { code: "SHIFT_TOO_LONG" } });
  });
});

describe("TimeRange.overlaps", () => {
  const base = range(at("08:00"), at("16:00"));

  it.each([
    ["16:00", "20:00", false], // spec 005 A4: alkaa täsmälleen toisen päättyessä
    ["06:00", "08:00", false],
    ["15:59", "20:00", true], // spec 005 H3
    ["06:00", "08:01", true],
    ["10:00", "12:00", true],
    ["06:00", "20:00", true],
    ["08:00", "16:00", true],
  ])("08–16 ja %s–%s → %s", (start, end, expected) => {
    const other = range(at(start), at(end));

    expect(base.overlaps(other)).toBe(expected); // V8
    expect(other.overlaps(base)).toBe(expected);
  });
});
