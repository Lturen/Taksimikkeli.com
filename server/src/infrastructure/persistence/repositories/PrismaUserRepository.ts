import { randomUUID } from "node:crypto";
import type { UserRepository } from "../../../domain/ports/UserRepository.js";
import { Email } from "../../../domain/shared/Email.js";
import { fail, ok, type Result } from "../../../domain/shared/Result.js";
import { emailTaken } from "../../../domain/users/emailTaken.js";
import { User } from "../../../domain/users/User.js";
import type { Prisma, User as UserRow } from "../generated/client.js";
import { isUniqueViolation, isUuid } from "./postgres.js";

/** Käyttäjät PostgreSQL:ssä. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findById(id: string): Promise<User | null> {
    if (!isUuid(id)) return null; // muu kuin UUID ei voi olla kenenkään tunniste
    const row = await this.db.user.findUnique({ where: { id } });
    return row ? toUser(row) : null;
  }

  /** NO KEY UPDATE ei estä samanaikaista kirjautumista, joka vain viittaa riviin (refresh_tokens). */
  async findByIdForUpdate(id: string): Promise<User | null> {
    if (!isUuid(id)) return null;
    await this.db.$queryRaw`SELECT id FROM users WHERE id = ${id}::uuid FOR NO KEY UPDATE`;
    return this.findById(id);
  }

  async findByEmail(email: Email): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email: email.value } });
    return row ? toUser(row) : null;
  }

  async listByIds(ids: readonly string[]): Promise<User[]> {
    const rows = await this.db.user.findMany({ where: { id: { in: [...ids] } } });
    return rows.map(toUser);
  }

  async listActive(): Promise<User[]> {
    const rows = await this.db.user.findMany({ where: { deletedAt: null } });
    return rows.map(toUser);
  }

  async add(user: User): Promise<Result<void>> {
    return uniqueEmail(this.db.user.create({ data: toRow(user) }));
  }

  async save(user: User): Promise<Result<void>> {
    const { id, ...data } = toRow(user);
    return uniqueEmail(this.db.user.update({ where: { id }, data }));
  }
}

/** Muuttaa uniikin indeksin virheen samaksi hylkäykseksi kuin K1:n tarkistus (003 H14). */
async function uniqueEmail(write: Promise<unknown>): Promise<Result<void>> {
  try {
    await write;
    return ok(undefined);
  } catch (error) {
    if (isUniqueViolation(error, "email")) return fail(emailTaken());
    throw error;
  }
}

function toRow(user: User): UserRow {
  return { ...user.toProps(), email: user.email.value };
}

function toUser(row: UserRow): User {
  return User.restore({
    id: row.id,
    name: row.name,
    email: Email.restore(row.email),
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt,
  });
}
