import { beforeEach, describe, expect, it } from "vitest";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import {
  UpdateVehicle,
  type UpdateVehicleCommand,
} from "../../src/application/vehicles/UpdateVehicle.js";
import type { User } from "../../src/domain/users/User.js";
import { imageBytes } from "./fakes/FakeImageStore.js";
import { PROACE, VehicleFixture } from "./fakes/vehicleFixture.js";

/** Use case UpdateVehicle: SuperAdmin muokkaa auton tietoja ja kuvaa (C1, C2, C3, C8). */

let f: VehicleFixture;
let mikko: User;
let matti: User;

beforeEach(async () => {
  f = new VehicleFixture("2027-01-05T10:00:00+02:00");
  ({ mikko, matti } = await f.seedStaff());
});

function update(actor: User, vehicleId: string, overrides: Partial<UpdateVehicleCommand> = {}) {
  return new UpdateVehicle(f.vehicleDeps).execute({
    currentUser: f.actor(actor),
    vehicleId,
    ...PROACE,
    ...overrides,
  });
}

describe("UpdateVehicle", () => {
  it("muuttaa tiedot, eikä oma rekisterinumero aiheuta virhettä", async () => {
    const id = await f.createId(mikko);

    const result = await update(mikko, id, { name: "Proace Verso", taxiNumber: "13002", seats: 7 }); // spec 004 A3

    expect(result).toMatchObject({
      ok: true,
      value: { name: "Proace Verso", registrationNumber: "ABC-123", taxiNumber: "13002", seats: 7 },
    });
  });

  it("hylkää työntekijän kutsun", async () => {
    const id = await f.createId(mikko);

    expect(await update(matti, id, { name: "X" })).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 004 H1
  });

  it("hylkää toisen auton numerot", async () => {
    await f.createId(mikko);
    const other = await f.createId(mikko, { registrationNumber: "XYZ-1", taxiNumber: "1" });

    expect(await update(mikko, other, { taxiNumber: "1" })).toMatchObject({
      error: { code: "REGISTRATION_NUMBER_TAKEN" },
    }); // spec 004 H6
    expect(await update(mikko, other, { registrationNumber: "XYZ-1" })).toMatchObject({
      error: { code: "TAXI_NUMBER_TAKEN" },
    }); // spec 004 H12
  });

  it("hylkää tuntemattoman auton", async () => {
    expect(await update(mikko, "tuntematon")).toMatchObject({
      error: { code: "VEHICLE_NOT_FOUND" },
    }); // spec 004 H10
  });
});

describe("Auton kuva (C8)", () => {
  const image = imageBytes("jpeg");

  it("nimetään auton nimestä, ja kuvateksti tallentuu", async () => {
    const result = await f.create(mikko, { image, imageAlt: { fi: "Musta tila-auto" } }); // spec 004 A11

    expect(result).toMatchObject({
      value: { image: { url: "/kuvat/autot/toyota-proace.webp", alt: { fi: "Musta tila-auto" } } },
    });
    expect(f.images.names()).toEqual(["autot/toyota-proace.webp"]);
  });

  it("saa vaihdettaessa uuden nimen, eikä vanhaa nimeä käytetä uudelleen", async () => {
    const id = await f.createId(mikko, { image });

    await update(mikko, id, { image });
    expect(f.images.names()).toEqual(["autot/toyota-proace-2.webp"]); // spec 004 A12
    await update(mikko, id, { removeImage: true });
    expect(f.images.names()).toEqual([]);
    await update(mikko, id, { image });
    expect(f.images.names()).toEqual(["autot/toyota-proace-3.webp"]);
  });

  it("säilyy, kun auton nimi muuttuu", async () => {
    const id = await f.createId(mikko, { image });

    const result = await update(mikko, id, { name: "Proace Verso" }); // spec 004 A13

    expect(result).toMatchObject({ value: { image: { url: "/kuvat/autot/toyota-proace.webp" } } });
    expect(f.images.names()).toEqual(["autot/toyota-proace.webp"]);
  });

  it("poistuu auton mukana", async () => {
    const id = await f.createId(mikko, { image });

    await new DeleteVehicle(f.vehicleDeps).execute({ currentUser: f.actor(mikko), vehicleId: id }); // spec 004 A14

    expect(f.images.names()).toEqual([]);
    expect(f.uow.vehicles.all()[0]?.image).toBeNull();
  });

  it("saa numeron, kun samannimisellä autolla on jo kuva", async () => {
    await f.createId(mikko, { image });
    await f.createId(mikko, { image, registrationNumber: "XYZ-1", taxiNumber: "1" }); // spec 004 A15

    expect(f.images.names()).toEqual(["autot/toyota-proace-2.webp", "autot/toyota-proace.webp"]);
  });

  it("hylätty muutos säilyttää vanhan kuvan eikä jätä uutta tiedostoa", async () => {
    const id = await f.createId(mikko, { image });
    await f.createId(mikko, { registrationNumber: "XYZ-1", taxiNumber: "1" });

    expect((await update(mikko, id, { image, registrationNumber: "XYZ-1" })).ok).toBe(false);
    const tooLong = { fi: "a".repeat(151) };
    expect((await update(mikko, id, { image, imageAlt: tooLong })).ok).toBe(false); // spec 004 H14, H15
    f.images.storeError = "IMAGE_UNREADABLE";
    expect((await update(mikko, id, { image })).ok).toBe(false);

    expect(f.images.names()).toEqual(["autot/toyota-proace.webp"]);
  });

  it("hylkää väärän tyypin ja kuvatekstin ilman kuvaa", async () => {
    expect(await f.create(mikko, { image: imageBytes("gif") })).toMatchObject({
      error: { code: "IMAGE_TYPE_NOT_ALLOWED" },
    }); // spec 004 H13
    expect(await f.create(mikko, { imageAlt: { fi: "Auto" } })).toMatchObject({
      error: { code: "FIELD_INVALID", details: { field: "imageAlt" } },
    }); // spec 004 H14
    expect(f.uow.vehicles.all()).toEqual([]);
  });
});
