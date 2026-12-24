import { randomUUID } from "node:crypto";
import type { VehicleRepository } from "../../../domain/ports/VehicleRepository.js";
import { fail, ok, type Result } from "../../../domain/shared/Result.js";
import { Vehicle } from "../../../domain/vehicles/Vehicle.js";
import {
  registrationNumberTaken,
  taxiNumberTaken,
} from "../../../domain/vehicles/vehicleViolations.js";
import type { Prisma } from "../generated/client.js";
import { isUniqueViolation, isUuid } from "./postgres.js";

/** Autot PostgreSQL:ssä. Numerot ovat uniikkeja osittaisilla indekseillä (C3, migraatio `autot`). */
export class PrismaVehicleRepository implements VehicleRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findByIdForUpdate(id: string): Promise<Vehicle | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM vehicles WHERE id = ${id}::uuid FOR NO KEY UPDATE`;
    const row = await this.db.vehicle.findUnique({ where: { id } });
    return row ? Vehicle.restore(row) : null;
  }

  async findActiveByRegistrationNumber(registrationNumber: string): Promise<Vehicle | null> {
    const row = await this.db.vehicle.findFirst({ where: { registrationNumber, deletedAt: null } });
    return row ? Vehicle.restore(row) : null;
  }

  async findActiveByTaxiNumber(taxiNumber: string): Promise<Vehicle | null> {
    const row = await this.db.vehicle.findFirst({ where: { taxiNumber, deletedAt: null } });
    return row ? Vehicle.restore(row) : null;
  }

  async listByIds(ids: readonly string[]): Promise<Vehicle[]> {
    const rows = await this.db.vehicle.findMany({ where: { id: { in: [...ids] } } });
    return rows.map((row) => Vehicle.restore(row));
  }

  async listActive(): Promise<Vehicle[]> {
    const rows = await this.db.vehicle.findMany({ where: { deletedAt: null } });
    return rows.map((row) => Vehicle.restore(row));
  }

  async existsAny(): Promise<boolean> {
    return (await this.db.vehicle.findFirst({ select: { id: true } })) !== null;
  }

  async add(vehicle: Vehicle): Promise<Result<void>> {
    return uniqueNumbers(this.db.vehicle.create({ data: vehicle.toProps() }));
  }

  async save(vehicle: Vehicle): Promise<Result<void>> {
    const { id, ...data } = vehicle.toProps();
    return uniqueNumbers(this.db.vehicle.update({ where: { id }, data }));
  }
}

/** Muuttaa uniikin indeksin virheen samaksi hylkäykseksi kuin C3:n tarkistus (004 H7). */
async function uniqueNumbers(write: Promise<unknown>): Promise<Result<void>> {
  try {
    await write;
    return ok(undefined);
  } catch (error) {
    if (isUniqueViolation(error, "registration_number")) return fail(registrationNumberTaken());
    if (isUniqueViolation(error, "taxi_number")) return fail(taxiNumberTaken());
    throw error;
  }
}
