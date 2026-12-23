import { LoginAttempts } from "../../../domain/auth/LoginAttempts.js";
import type { LoginAttemptRepository } from "../../../domain/ports/LoginAttemptRepository.js";
import type { Email } from "../../../domain/shared/Email.js";
import type { Prisma } from "../generated/client.js";

/** Kirjautumisyritykset PostgreSQL:ssä sähköpostin mukaan (A106). */
export class PrismaLoginAttemptRepository implements LoginAttemptRepository {
  constructor(private readonly db: Prisma.TransactionClient) {}

  /** Neuvoa-antava lukko sähköpostin mukaan, koska rivilukko ei toimi ennen kuin rivi on olemassa. */
  async findByEmailForUpdate(email: Email): Promise<LoginAttempts | null> {
    await this.db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${email.value}, 0))`;
    const row = await this.db.loginAttempt.findUnique({ where: { email: email.value } });
    if (!row) return null;
    return LoginAttempts.restore({
      email,
      failedCount: row.failedCount,
      lockedUntil: row.lockedUntil,
    });
  }

  async save(attempts: LoginAttempts): Promise<void> {
    const { email, failedCount, lockedUntil } = attempts.toProps();
    await this.db.loginAttempt.upsert({
      where: { email: email.value },
      create: { email: email.value, failedCount, lockedUntil },
      update: { failedCount, lockedUntil },
    });
  }
}
