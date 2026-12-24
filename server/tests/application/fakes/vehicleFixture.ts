import { CreateVehicle } from "../../../src/application/vehicles/CreateVehicle.js";
import type { VehicleInput } from "../../../src/application/vehicles/vehicleImage.js";
import type { VehicleDetails } from "../../../src/domain/vehicles/Vehicle.js";
import type { User } from "../../../src/domain/users/User.js";
import { AuthFixture } from "./authFixture.js";
import { FakeImageStore } from "./FakeImageStore.js";
import { RecordingLogger } from "./RecordingLogger.js";

/** Kelvolliset tiedot, joita testi muuttaa. */
export const PROACE: VehicleDetails = {
  name: "Toyota Proace",
  registrationNumber: "ABC-123",
  taxiNumber: "13001",
  seats: 8,
};

/** Yhteinen lähtötila autojen use case -testeille (speksi 004). */
export class VehicleFixture extends AuthFixture {
  readonly images = new FakeImageStore();
  readonly logger = new RecordingLogger();

  /** Autojen use casejen riippuvuudet. */
  readonly vehicleDeps = {
    unitOfWork: this.uow,
    clock: this.clock,
    settings: this.settings,
    imageStore: this.images,
    logger: this.logger,
  };

  /** Luo SuperAdminin ja työntekijän. */
  async seedStaff(): Promise<{ mikko: User; matti: User }> {
    const mikko = await this.seedUser({
      email: "mikko@taksimikkeli.com",
      role: "SuperAdmin",
      name: "Mikko",
    });
    const matti = await this.seedUser({ email: "matti@taksimikkeli.com" });
    return { mikko, matti };
  }

  /** Lisää auton use casella ja palauttaa tuloksen sellaisenaan. */
  create(actor: User, overrides: Partial<VehicleInput> = {}) {
    return new CreateVehicle(this.vehicleDeps).execute({
      currentUser: this.actor(actor),
      ...PROACE,
      ...overrides,
    });
  }

  /** Lisää auton ja palauttaa sen tunnisteen. */
  async createId(actor: User, overrides: Partial<VehicleInput> = {}): Promise<string> {
    const result = await this.create(actor, overrides);
    if (!result.ok) throw new Error(`Testin auton lisäys epäonnistui: ${result.error.code}`);
    return result.value.id;
  }
}
