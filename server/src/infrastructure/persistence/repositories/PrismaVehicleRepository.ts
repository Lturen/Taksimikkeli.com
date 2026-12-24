import { randomUUID } from "node:crypto";
import type { VehicleRepository } from "../../../domain/ports/VehicleRepository.js";
import { LocalizedText } from "../../../domain/shared/LocalizedText.js";
import { fail, ok, type Result } from "../../../domain/shared/Result.js";
import { Vehicle } from "../../../domain/vehicles/Vehicle.js";
import {
  registrationNumberTaken,
  taxiNumberTaken,
} from "../../../domain/vehicles/vehicleViolations.js";
import type { Prisma, Vehicle as VehicleRow } from "../generated/client.js";
import { fromImageColumns, isUniqueViolation, isUuid, toImageColumns } from "./postgres.js";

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
    return row ? toVehicle(row) : null;
  }

  async findActiveByRegistrationNumber(registrationNumber: string): Promise<Vehicle | null> {
    const row = await this.db.vehicle.findFirst({ where: { registrationNumber, deletedAt: null } });
    return row ? toVehicle(row) : null;
  }

  async findActiveByTaxiNumber(taxiNumber: string): Promise<Vehicle | null> {
    const row = await this.db.vehicle.findFirst({ where: { taxiNumber, deletedAt: null } });
    return row ? toVehicle(row) : null;
  }

  async listByIds(ids: readonly string[]): Promise<Vehicle[]> {
    const rows = await this.db.vehicle.findMany({ where: { id: { in: [...ids] } } });
    return rows.map((row) => toVehicle(row));
  }

  async listActive(): Promise<Vehicle[]> {
    const rows = await this.db.vehicle.findMany({ where: { deletedAt: null } });
    return rows.map((row) => toVehicle(row));
  }

  async existsAny(): Promise<boolean> {
    return (await this.db.vehicle.findFirst({ select: { id: true } })) !== null;
  }

  async isImageFileNameTaken(imageFileName: string): Promise<boolean> {
    // Neuvoa-antava lukko: vapaata nimeä ei voi lukita rivinä, koska riviä ei vielä ole.
    await this.db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('vehicles.names', 0))`;
    return (await this.db.vehicle.count({ where: { imageFileName } })) > 0;
  }

  async add(vehicle: Vehicle): Promise<Result<void>> {
    return uniqueNumbers(this.db.vehicle.create({ data: toRow(vehicle) }));
  }

  async save(vehicle: Vehicle): Promise<Result<void>> {
    const { id, ...data } = toRow(vehicle);
    return uniqueNumbers(this.db.vehicle.update({ where: { id }, data }));
  }
}

function toRow(vehicle: Vehicle): VehicleRow {
  const { image, imageAlt, ...fields } = vehicle.toProps();
  return {
    ...fields,
    ...toImageColumns(image),
    imageAltFi: imageAlt?.fi ?? null,
    imageAltEn: imageAlt?.en ?? null,
  };
}

function toVehicle(row: VehicleRow): Vehicle {
  const { imageFileName, imageWidth, imageHeight, imageAltFi, imageAltEn, ...fields } = row;
  return Vehicle.restore({
    ...fields,
    image: fromImageColumns({ imageFileName, imageWidth, imageHeight }),
    imageAlt:
      imageAltFi === null ? null : LocalizedText.restore({ fi: imageAltFi, en: imageAltEn }),
  });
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
