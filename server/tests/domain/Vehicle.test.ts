import { describe, expect, it } from "vitest";
import { Vehicle, type VehicleDetails } from "../../src/domain/vehicles/Vehicle.js";

/** Entiteetti Vehicle: tietojen muoto ja raja-arvot (C2), tila (C4) ja pehmeä poisto (C5). */

const NOW = new Date("2027-01-05T10:00:00+02:00");
const LIMITS = {
  nameMaxLength: 100,
  registrationNumberMaxLength: 10,
  taxiNumberMaxLength: 10,
  maxSeats: 8,
  imageAltMaxLength: 150,
};
const DETAILS: VehicleDetails = {
  name: "Toyota Proace",
  registrationNumber: "ABC-123",
  taxiNumber: "13001",
  seats: 8,
};

function create(overrides: Partial<VehicleDetails> = {}, limits = LIMITS) {
  return Vehicle.create({ id: "auto-1", ...DETAILS, ...overrides }, limits);
}

function vehicle(): Vehicle {
  const result = create();
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("Vehicle.create", () => {
  it("siistii tiedot, ja uusi auto on Käytössä", () => {
    const result = create({
      name: " Toyota Proace ",
      registrationNumber: " abc-123 ",
      taxiNumber: " 13001 ",
    }); // spec 004 A2, O2, O5

    if (!result.ok) throw new Error(result.error.code);
    expect(result.value.toProps()).toEqual({
      id: "auto-1",
      ...DETAILS,
      status: "InUse",
      image: null,
      imageAlt: null,
      nextImageNumber: 1,
      deletedAt: null,
    });
  });

  it.each([
    { name: "a" },
    { name: "a".repeat(100) },
    { registrationNumber: "A" },
    { registrationNumber: "A".repeat(10) },
    { taxiNumber: "0" },
    { taxiNumber: "1".repeat(10) },
    { seats: 1 },
    { seats: 8 },
  ])("hyväksyy raja-arvon %j", (overrides) => {
    expect(create(overrides).ok).toBe(true); // spec 004 A8
  });

  it.each([
    [{ name: "" }, "name", "required"], // spec 004 H3
    [{ name: "   " }, "name", "required"], // spec 004 H3
    [{ name: "a".repeat(101) }, "name", "tooLong"], // spec 004 H3
    [{ registrationNumber: " " }, "registrationNumber", "required"], // spec 004 H4
    [{ registrationNumber: "A".repeat(11) }, "registrationNumber", "tooLong"], // spec 004 H4
    [{ seats: 0 }, "seats", "range"], // spec 004 H5
    [{ seats: 9 }, "seats", "range"], // spec 004 H5
    [{ seats: 2.5 }, "seats", "range"], // spec 004 H5
    [{ taxiNumber: "" }, "taxiNumber", "required"], // spec 004 H11
    [{ taxiNumber: "1".repeat(11) }, "taxiNumber", "tooLong"], // spec 004 H11
    [{ taxiNumber: "12A44" }, "taxiNumber", "format"], // spec 004 H11
  ])("hylkää %j", (overrides, field, reason) => {
    expect(create(overrides)).toMatchObject({
      ok: false,
      error: { code: "FIELD_INVALID", details: { field, reason } },
    });
  });

  it("saa rajat parametrina", () => {
    expect(create({ seats: 8 }, { ...LIMITS, maxSeats: 7 }).ok).toBe(false); // kielto 7
  });
});

describe("Vehicle – muutokset", () => {
  it("muuttaa tiedot ja säilyttää tilan", () => {
    const v = vehicle();
    v.changeStatus("InService");

    const result = v.updateDetails({ ...DETAILS, name: "Proace", taxiNumber: "13002" }, LIMITS); // spec 004 A3

    expect(result.ok).toBe(true);
    expect(v.toProps()).toMatchObject({ name: "Proace", taxiNumber: "13002", status: "InService" });
  });

  it("ei muuta mitään, kun jokin tieto on virheellinen", () => {
    const v = vehicle();

    expect(v.updateDetails({ ...DETAILS, name: "Uusi", seats: 9 }, LIMITS).ok).toBe(false);
    expect(v.toProps()).toEqual(vehicle().toProps());
  });

  it("vaihtaa tilan huoltoon ja takaisin", () => {
    const v = vehicle();
    v.changeStatus("InService"); // spec 004 A4
    expect(v.status).toBe("InService");
    v.changeStatus("InUse"); // spec 004 A5
    expect(v.status).toBe("InUse");
  });

  it("merkitsee poistetuksi ja säilyttää nimen", () => {
    const v = vehicle();
    v.markDeleted(NOW); // spec 004 A6
    expect(v.isDeleted).toBe(true);
    expect(v.name).toBe("Toyota Proace");
  });
});
