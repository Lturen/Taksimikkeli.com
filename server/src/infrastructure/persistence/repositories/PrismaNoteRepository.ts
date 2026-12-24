import { randomUUID } from "node:crypto";
import { Note } from "../../../domain/notes/Note.js";
import type { NoteFilter, NoteRepository } from "../../../domain/ports/NoteRepository.js";
import { ok, type Result } from "../../../domain/shared/Result.js";
import type { Note as NoteRow, Prisma } from "../generated/client.js";
import { isUuid } from "./postgres.js";

const NEWEST_FIRST = { orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }] };

/** Muistiinpanot PostgreSQL:ssä. Vuoron poisto irrottaa liitoksen myös kannassa (M7). */
export class PrismaNoteRepository implements NoteRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findByIdForUpdate(id: string): Promise<Note | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM notes WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await this.db.note.findUnique({ where: { id } });
    return row ? toNote(row) : null;
  }

  async listPage(filter: NoteFilter, { page, pageSize }: { page: number; pageSize: number }) {
    const { vehicleId, period } = filter;
    if (vehicleId !== undefined && !isUuid(vehicleId)) return { items: [], total: 0 };
    const where: Prisma.NoteWhereInput = {
      ...(vehicleId === undefined ? {} : { vehicleId }),
      ...(period === undefined
        ? {}
        : {
            OR: [
              { createdAt: { gte: period.createdFrom, lt: period.createdBefore } },
              { date: { gte: toDate(period.from), lte: toDate(period.to) } },
            ],
          }),
    };
    const rows = await this.db.note.findMany({
      where,
      ...NEWEST_FIRST,
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return { items: rows.map(toNote), total: await this.db.note.count({ where }) };
  }

  async listForVehicles(ids: readonly string[]): Promise<Note[]> {
    return this.list({ vehicleId: { in: [...ids] } });
  }

  async listForShifts(ids: readonly string[]): Promise<Note[]> {
    return this.list({ shiftId: { in: [...ids] } });
  }

  async listForDates(from: string, to: string): Promise<Note[]> {
    return this.list({ date: { gte: toDate(from), lte: toDate(to) } });
  }

  async detachShift(shiftId: string): Promise<void> {
    await this.db.note.updateMany({ where: { shiftId }, data: { shiftId: null } });
  }

  async add(note: Note): Promise<Result<void>> {
    await this.db.note.create({ data: toRow(note) });
    return ok(undefined);
  }

  async save(note: Note): Promise<Result<void>> {
    const { id, ...data } = toRow(note);
    await this.db.note.update({ where: { id }, data });
    return ok(undefined);
  }

  async delete(id: string): Promise<void> {
    await this.db.note.delete({ where: { id } });
  }

  private async list(where: Prisma.NoteWhereInput): Promise<Note[]> {
    return (await this.db.note.findMany({ where, ...NEWEST_FIRST })).map(toNote);
  }
}

function toRow(note: Note): NoteRow {
  const { date, ...fields } = note.toProps();
  return { ...fields, date: date === null ? null : toDate(date) };
}

function toNote({ date, ...fields }: NoteRow): Note {
  return Note.restore({ ...fields, date: date === null ? null : date.toISOString().slice(0, 10) });
}

/** Prisma esittää `date`-sarakkeen päivän keskiyönä UTC-ajassa. */
function toDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}
