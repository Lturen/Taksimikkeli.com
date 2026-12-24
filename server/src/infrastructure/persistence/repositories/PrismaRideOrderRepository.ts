import { randomUUID } from "node:crypto";
import type { RideOrderRepository } from "../../../domain/ports/RideOrderRepository.js";
import { RideOrder } from "../../../domain/rideOrders/RideOrder.js";
import { Email } from "../../../domain/shared/Email.js";
import { ok, type Result } from "../../../domain/shared/Result.js";
import type { Prisma, RideOrder as RideOrderRow } from "../generated/client.js";
import { isUuid } from "./postgres.js";

/** Kyytitilaukset PostgreSQL:ssä. */
export class PrismaRideOrderRepository implements RideOrderRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findById(id: string): Promise<RideOrder | null> {
    if (!isUuid(id)) return null;
    const row = await this.db.rideOrder.findUnique({ where: { id } });
    return row ? toRideOrder(row) : null;
  }

  async findByIdForUpdate(id: string): Promise<RideOrder | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM ride_orders WHERE id = ${id}::uuid FOR UPDATE`;
    return this.findById(id);
  }

  async listAll(): Promise<RideOrder[]> {
    return (await this.db.rideOrder.findMany({ orderBy: { createdAt: "asc" } })).map(toRideOrder);
  }

  async listCreatedAtByIpSince(ipAddress: string, since: Date): Promise<Date[]> {
    const key = `ride_orders.ip:${ipAddress}`;
    await this.db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
    const rows = await this.db.rideOrder.findMany({
      where: { ipAddress, createdAt: { gt: since } },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    });
    return rows.map((row) => row.createdAt);
  }

  async add(order: RideOrder): Promise<Result<void>> {
    await this.db.rideOrder.create({ data: toRow(order) });
    return ok(undefined);
  }

  async save(order: RideOrder): Promise<Result<void>> {
    const { id, ...data } = toRow(order);
    await this.db.rideOrder.update({ where: { id }, data });
    return ok(undefined);
  }

  async deleteCreatedAtOrBefore(limit: Date): Promise<number> {
    const { count } = await this.db.rideOrder.deleteMany({ where: { createdAt: { lte: limit } } });
    return count;
  }
}

function toRow(order: RideOrder): RideOrderRow {
  const { email, ...fields } = order.toProps();
  return { ...fields, email: email.value };
}

function toRideOrder({ email, ...fields }: RideOrderRow): RideOrder {
  return RideOrder.restore({ ...fields, email: Email.restore(email) });
}
