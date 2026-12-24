import { randomUUID } from "node:crypto";
import type { ShiftRepository } from "../../../domain/ports/ShiftRepository.js";
import { fail, ok, type Result } from "../../../domain/shared/Result.js";
import { TimeRange } from "../../../domain/shared/TimeRange.js";
import { Shift } from "../../../domain/shifts/Shift.js";
import { driverOnShift, vehicleOnShift } from "../../../domain/shifts/shiftViolations.js";
import type { Prisma, Shift as ShiftRow } from "../generated/client.js";
import { isExclusionViolation, isUuid } from "./postgres.js";

const BY_START = [
  { startsAt: "asc" },
  { id: "asc" },
] satisfies Prisma.ShiftOrderByWithRelationInput[];

/** Vuorot PostgreSQL:ssä. Päällekkäisyyden estää myös exclusion constraint (V2, V3, migraatio `vuorot`). */
export class PrismaShiftRepository implements ShiftRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findByIdForUpdate(id: string): Promise<Shift | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM shifts WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await this.db.shift.findUnique({ where: { id } });
    return row ? toShift(row) : null;
  }

  async findOverlappingForVehicle(vehicleId: string, range: TimeRange, exceptId?: string) {
    return this.list({ vehicleId, ...overlapping(range), ...except(exceptId) });
  }

  async findOverlappingForDriver(driverId: string, range: TimeRange, exceptId?: string) {
    return this.list({ driverId, ...overlapping(range), ...except(exceptId) });
  }

  async listOverlapping(range: TimeRange): Promise<Shift[]> {
    return this.list(overlapping(range));
  }

  async listByIds(ids: readonly string[]): Promise<Shift[]> {
    return this.list({ id: { in: [...ids] } });
  }

  async listOngoing(now: Date): Promise<Shift[]> {
    return this.list({ startsAt: { lte: now }, endsAt: { gt: now } });
  }

  async listNotEndedForVehicle(vehicleId: string, now: Date): Promise<Shift[]> {
    return this.list({ vehicleId, endsAt: { gt: now } });
  }

  async add(shift: Shift): Promise<Result<void>> {
    return noOverlap(this.db.shift.create({ data: toRow(shift) }));
  }

  async save(shift: Shift): Promise<Result<void>> {
    const { id, ...data } = toRow(shift);
    return noOverlap(this.db.shift.update({ where: { id }, data }));
  }

  async delete(id: string): Promise<void> {
    await this.db.shift.delete({ where: { id } });
  }

  async deleteUpcomingForDriver(driverId: string, now: Date): Promise<void> {
    await this.db.shift.deleteMany({ where: { driverId, startsAt: { gt: now } } });
  }

  private async list(where: Prisma.ShiftWhereInput): Promise<Shift[]> {
    const rows = await this.db.shift.findMany({ where, orderBy: BY_START });
    return rows.map(toShift);
  }
}

/** Sama ehto kuin `TimeRange.overlaps` (V8). */
function overlapping(range: TimeRange): Prisma.ShiftWhereInput {
  return { startsAt: { lt: range.endsAt }, endsAt: { gt: range.startsAt } };
}

function except(id: string | undefined): Prisma.ShiftWhereInput {
  return id === undefined ? {} : { id: { not: id } };
}

/** Muuttaa exclusion constraintin virheen samaksi hylkäykseksi kuin V2:n ja V3:n tarkistus. */
async function noOverlap(write: Promise<unknown>): Promise<Result<void>> {
  try {
    await write;
    return ok(undefined);
  } catch (error) {
    if (isExclusionViolation(error, "shifts_vehicle_no_overlap")) return fail(vehicleOnShift());
    if (isExclusionViolation(error, "shifts_driver_no_overlap")) return fail(driverOnShift());
    throw error;
  }
}

function toRow(shift: Shift): ShiftRow {
  const { range, ...fields } = shift.toProps();
  return { ...fields, startsAt: range.startsAt, endsAt: range.endsAt };
}

function toShift(row: ShiftRow): Shift {
  const { startsAt, endsAt, ...fields } = row;
  return Shift.restore({ ...fields, range: TimeRange.restore({ startsAt, endsAt }) });
}
