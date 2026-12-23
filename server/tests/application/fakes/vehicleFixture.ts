import { CreateVehicle } from "../../../src/application/vehicles/CreateVehicle.js";
import type { VehicleDetails } from "../../../src/domain/vehicles/Vehicle.js";
import type { User } from "../../../src/domain/users/User.js";
import { AuthFixture } from "./authFixture.js";

/** Kelvolliset tiedot, joita testi muuttaa. */
export const PROACE: VehicleDetails = {
  name: "Toyota Proace",
  registrationNumber: "ABC-123",
  taxiNumber: "13001",
  seats: 8,
};

/** Yhteinen lähtötila autojen use case -testeille (speksi 004). */
export class VehicleFixture extends AuthFixture {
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
  create(actor: User, overrides: Partial<VehicleDetails> = {}) {
    return new CreateVehicle({ unitOfWork: this.uow, settings: this.settings }).execute({
      currentUser: this.actor(actor),
      ...PROACE,
      ...overrides,
    });
  }

  /** Lisää auton ja palauttaa sen tunnisteen. */
  async createId(actor: User, overrides: Partial<VehicleDetails> = {}): Promise<string> {
    const result = await this.create(actor, overrides);
    if (!result.ok) throw new Error(`Testin auton lisäys epäonnistui: ${result.error.code}`);
    return result.value.id;
  }
}
