import type { VehicleRepository } from "../../../src/domain/ports/VehicleRepository.js";
import { fail, ok, type Result } from "../../../src/domain/shared/Result.js";
import { Vehicle, type VehicleProps } from "../../../src/domain/vehicles/Vehicle.js";
import {
  registrationNumberTaken,
  taxiNumberTaken,
} from "../../../src/domain/vehicles/vehicleViolations.js";

/** Autot muistissa. Tila tallennetaan kopioina kuten tietokantaan. */
export class InMemoryVehicleRepository implements VehicleRepository {
  private readonly rows = new Map<string, VehicleProps>();
  private sequence = 0;

  nextId(): string {
    this.sequence += 1;
    return `20000000-0000-4000-8000-${String(this.sequence).padStart(12, "0")}`;
  }

  async findByIdForUpdate(id: string): Promise<Vehicle | null> {
    const row = this.rows.get(id);
    return row ? Vehicle.restore(row) : null;
  }

  async findActiveByRegistrationNumber(registrationNumber: string): Promise<Vehicle | null> {
    return this.active().find((v) => v.registrationNumber === registrationNumber) ?? null;
  }

  async findActiveByTaxiNumber(taxiNumber: string): Promise<Vehicle | null> {
    return this.active().find((v) => v.taxiNumber === taxiNumber) ?? null;
  }

  /** Autot vuoroihin ja muistiinpanoihin, myös poistetut (C5, M7). */
  async listByIds(ids: readonly string[]): Promise<Vehicle[]> {
    return this.all().filter((vehicle) => ids.includes(vehicle.id));
  }

  async listActive(): Promise<Vehicle[]> {
    return this.active();
  }

  async existsAny(): Promise<boolean> {
    return this.rows.size > 0;
  }

  async isImageFileNameTaken(fileName: string): Promise<boolean> {
    return this.all().some((v) => v.image?.fileName === fileName);
  }

  async add(vehicle: Vehicle): Promise<Result<void>> {
    return this.store(vehicle);
  }

  async save(vehicle: Vehicle): Promise<Result<void>> {
    return this.store(vehicle);
  }

  /** Testin apu: kaikki autot, myös poistetut. */
  all(): Vehicle[] {
    return [...this.rows.values()].map((row) => Vehicle.restore(row));
  }

  private active(): Vehicle[] {
    return this.all().filter((v) => !v.isDeleted);
  }

  /** Uniikit numerot poistamattomissa kuten tietokannan indekseissä (C3). */
  private store(vehicle: Vehicle): Result<void> {
    const others = vehicle.isDeleted ? [] : this.active().filter((v) => v.id !== vehicle.id);
    if (others.some((v) => v.registrationNumber === vehicle.registrationNumber))
      return fail(registrationNumberTaken());
    if (others.some((v) => v.taxiNumber === vehicle.taxiNumber)) return fail(taxiNumberTaken());
    this.rows.set(vehicle.id, vehicle.toProps());
    return ok(undefined);
  }
}
