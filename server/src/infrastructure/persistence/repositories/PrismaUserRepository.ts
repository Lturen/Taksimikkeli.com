import { randomUUID } from "node:crypto";
import type { UserRepository } from "../../../domain/ports/UserRepository.js";
import { Email } from "../../../domain/shared/Email.js";
import { User } from "../../../domain/users/User.js";
import type { Prisma, User as UserRow } from "../generated/client.js";

/** Käyttäjät PostgreSQL:ssä. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  nextId(): string {
    return randomUUID();
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { id } });
    return row ? toUser(row) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email: email.value } });
    return row ? toUser(row) : null;
  }

  async add(user: User): Promise<void> {
    await this.db.user.create({ data: toRow(user) });
  }

  async save(user: User): Promise<void> {
    const { id, ...data } = toRow(user);
    await this.db.user.update({ where: { id }, data });
  }
}

function toRow(user: User): UserRow {
  return {
    id: user.id,
    name: user.name,
    email: user.email.value,
    passwordHash: user.passwordHash,
    role: user.role,
    createdAt: user.createdAt,
    deletedAt: user.deletedAt,
  };
}

function toUser(row: UserRow): User {
  const email = Email.create(row.email);
  if (!email.ok) throw new Error(`Tietokannassa on virheellinen sähköposti käyttäjällä ${row.id}`);
  return User.restore({
    id: row.id,
    name: row.name,
    email: email.value,
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt,
  });
}
