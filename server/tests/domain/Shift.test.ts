import { describe, expect, it } from "vitest";
import { TimeRange } from "../../src/domain/shared/TimeRange.js";
import { Shift } from "../../src/domain/shifts/Shift.js";

/** Entiteetti Shift: menneisyys, kesken oleva ja päättynyt vuoro (V9) sekä lisätieto (V10). */

const at = (time: string): Date => new Date(`2027-01-04T${time}:00+02:00`);
const LIMITS = { infoMaxLength: 500 };

function range(start: string, end: string): TimeRange {
  const result = TimeRange.create({ startsAt: at(start), endsAt: at(end) });
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

const details = (start = "08:00", end = "16:00", info: string | null = null) => ({
  driverId: "matti",
  vehicleId: "mercedes",
  range: range(start, end),
  info,
});

const create = (start: string, end: string, now: Date, info: string | null = null) =>
  Shift.create({ id: "vuoro", createdById: "mikko", ...details(start, end, info) }, LIMITS, now);

/** Vuoro ma 8–16, joka on luotu aamulla. */
function shift(): Shift {
  const result = create("08:00", "16:00", at("06:00"));
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

const code = (result: { ok: boolean; error?: { code: string } }) => result.error?.code ?? "OK";

describe("Shift.create", () => {
  it("luo vuoron kuluvalle minuutille, vaikka sekunteja on kulunut", () => {
    const now = new Date("2027-01-04T12:00:45+02:00");

    expect(create("12:00", "16:00", now).ok).toBe(true); // spec 005 A8, O2
    expect(code(create("11:59", "16:00", now))).toBe("SHIFT_START_IN_PAST"); // spec 005 H10
  });

  it("siistii lisätiedon, ja tyhjä tarkoittaa puuttuvaa", () => {
    const info = (value: string | null) => {
      const result = create("08:00", "16:00", at("06:00"), value);
      return result.ok ? result.value.info : result.error.code;
    };

    expect(info(" Kela-ajo ")).toBe("Kela-ajo");
    expect(info("  ")).toBeNull();
    expect(info("a".repeat(500))).toHaveLength(500);
    expect(info("a".repeat(501))).toBe("FIELD_INVALID"); // spec 005 H20, V10
  });
});

describe("Shift.update", () => {
  it("muuttaa tulevan vuoron kaikki tiedot", () => {
    const s = shift();
    const changed = { driverId: "liisa", vehicleId: "caddy", range: range("10:00", "18:00") };

    expect(s.update({ ...changed, info: "Uusi" }, LIMITS, at("07:59")).ok).toBe(true); // spec 005 A7
    expect(s).toMatchObject({ driverId: "liisa", vehicleId: "caddy", info: "Uusi" });
    expect(s.range.startsAt).toEqual(at("10:00"));
  });

  it("hylkää tulevan vuoron siirron menneisyyteen", () => {
    const s = shift();

    expect(code(s.update(details("06:59", "16:00"), LIMITS, at("07:00")))).toBe(
      "SHIFT_START_IN_PAST",
    ); // spec 005 H10
    expect(s.range.startsAt).toEqual(at("08:00"));
  });

  it("muuttaa kesken olevasta vain päättymisajan, kuluva minuutti kelpaa", () => {
    for (const end of ["12:00", "18:00"]) {
      const s = shift();
      expect(s.update(details("08:00", end), LIMITS, at("12:00")).ok).toBe(true); // spec 005 A8, A9
      expect(s.range.endsAt).toEqual(at(end));
    }
  });

  it.each([
    details("09:00"),
    { ...details(), driverId: "liisa" },
    { ...details(), vehicleId: "caddy" },
    { ...details(), info: "Uusi" },
  ])("hylkää kesken olevan muun muutoksen (tapaus %#)", (change) => {
    expect(code(shift().update(change, LIMITS, at("08:00")))).toBe("SHIFT_ONLY_END_EDITABLE"); // spec 005 H11
  });

  it("hylkää päättymisen menneisyyteen", () => {
    expect(code(shift().update(details("08:00", "11:59"), LIMITS, at("12:00")))).toBe(
      "SHIFT_END_IN_PAST",
    ); // spec 005 H12
  });

  it("hylkää päättyneen vuoron muokkauksen, myös täsmälleen päättymishetkellä", () => {
    expect(code(shift().update(details("08:00", "18:00"), LIMITS, at("16:00")))).toBe(
      "SHIFT_ENDED",
    ); // spec 005 H16
  });
});

describe("Shift.ensureDeletable", () => {
  it("riippuu vain annetusta hetkestä", () => {
    const s = shift(); // kellotesti: sama vuoro, kello siirtyy

    expect(code(s.ensureDeletable(at("07:59")))).toBe("OK"); // spec 005 A10
    expect(code(s.ensureDeletable(at("08:00")))).toBe("SHIFT_ALREADY_STARTED"); // spec 005 H15
    expect(code(s.ensureDeletable(at("16:00")))).toBe("SHIFT_ENDED"); // spec 005 H16
  });
});

describe("Shift.restore", () => {
  it("palauttaa vuoron tarkistamatta sääntöjä", () => {
    const props = shift().toProps();

    expect(Shift.restore(props).toProps()).toEqual(props);
  });
});
