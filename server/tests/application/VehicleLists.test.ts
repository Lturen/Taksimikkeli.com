import { beforeEach, describe, expect, it } from "vitest";
import { GetFleet } from "../../src/application/site/GetFleet.js";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import { ListVehicles } from "../../src/application/vehicles/ListVehicles.js";
import { SeedVehicles } from "../../src/application/vehicles/SeedVehicles.js";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import type { User } from "../../src/domain/users/User.js";
import { VehicleFixture } from "./fakes/vehicleFixture.js";

/** Autojen listat: hallinta (004 O3, O4), sivuston kalusto (C7) ja alkutilanne (004 O1). */

let f: VehicleFixture;
let mikko: User;

function seed() {
  return new SeedVehicles({ unitOfWork: f.uow, settings: f.settings }).execute();
}

beforeEach(async () => {
  f = new VehicleFixture("2027-01-05T10:00:00+02:00");
  ({ mikko } = await f.seedStaff());
});

describe("ListVehicles ja GetFleet", () => {
  beforeEach(async () => {
    const currentUser = f.actor(mikko);
    await f.createId(mikko, { name: "Öljyauto", registrationNumber: "A-1", taxiNumber: "1" });
    const inService = await f.createId(mikko, {
      name: "Caddy",
      registrationNumber: "A-2",
      taxiNumber: "2",
      seats: 4,
    });
    const deleted = await f.createId(mikko, { registrationNumber: "A-3", taxiNumber: "3" });
    await new SetVehicleStatus({ unitOfWork: f.uow }).execute({
      currentUser,
      vehicleId: inService,
      status: "InService",
    });
    await new DeleteVehicle({ unitOfWork: f.uow, clock: f.clock }).execute({
      currentUser,
      vehicleId: deleted,
    });
  });

  it("hallinnan lista on nimen mukaan ilman poistettuja", async () => {
    const result = await new ListVehicles({ unitOfWork: f.uow }).execute({
      currentUser: f.actor(mikko),
    }); // spec 004 A7, O4

    expect(result.ok && result.value.map((v) => [v.name, v.status])).toEqual([
      ["Caddy", "InService"],
      ["Öljyauto", "InUse"],
    ]);
  });

  it("kaluston kortissa ei ole rekisterinumeroa, tilaa eikä tunnistetta", async () => {
    const result = await new GetFleet({ unitOfWork: f.uow }).execute(); // spec 004 A10, C7

    expect(result.ok && result.value).toEqual([
      { name: "Caddy", seats: 4, taxiNumber: "2" },
      { name: "Öljyauto", seats: 8, taxiNumber: "1" },
    ]);
  });
});

describe("SeedVehicles", () => {
  it("luo kaksi autoa vain kerran", async () => {
    expect(await seed()).toMatchObject({ value: { created: 2 } });
    expect(await seed()).toMatchObject({ value: { created: 0 } }); // spec 004 A1

    expect(f.uow.vehicles.all().map((v) => [v.name, v.taxiNumber, v.seats, v.status])).toEqual([
      ["Mercedes-Benz E", "12944", 4, "InUse"],
      ["Volkswagen Caddy Maxi", "0", 4, "InUse"],
    ]);
    // Mercedeksen numero on oikea, Caddyn paikkamerkki (004 O1).
    expect(f.uow.vehicles.all().map((v) => v.registrationNumber)).toEqual(["LSK-149", "XXX-002"]);
  });

  it("ei luo autoja uudelleen, vaikka ne on korjattu tai poistettu", async () => {
    await seed();
    for (const v of f.uow.vehicles.all()) {
      await new DeleteVehicle({ unitOfWork: f.uow, clock: f.clock }).execute({
        currentUser: f.actor(mikko),
        vehicleId: v.id,
      });
    }

    expect(await seed()).toMatchObject({ value: { created: 0 } }); // spec 004 O1
  });
});
