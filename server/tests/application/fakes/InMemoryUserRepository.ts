import type { UserRepository } from "../../../src/domain/ports/UserRepository.js";
import type { Email } from "../../../src/domain/shared/Email.js";
import { fail, ok, type Result } from "../../../src/domain/shared/Result.js";
import { emailTaken } from "../../../src/domain/users/emailTaken.js";
import { User, type UserProps } from "../../../src/domain/users/User.js";

/**
 * Käyttäjät muistissa. Haku sähköpostilla löytää myös poistetut (K1, A15).
 * Tila tallennetaan kopioina kuten tietokantaan, jotta entiteetin muutos ei näy ennen tallennusta.
 */
export class InMemoryUserRepository implements UserRepository {
  private readonly rows = new Map<string, UserProps>();
  private sequence = 0;

  nextId(): string {
    this.sequence += 1;
    return `00000000-0000-4000-8000-${String(this.sequence).padStart(12, "0")}`;
  }

  async findById(id: string): Promise<User | null> {
    const row = this.rows.get(id);
    return row ? User.restore(row) : null;
  }

  async findByIdForUpdate(id: string): Promise<User | null> {
    return this.findById(id);
  }

  async findByEmail(email: Email): Promise<User | null> {
    return this.all().find((user) => user.email.equals(email)) ?? null;
  }

  /** Nimet vuoroihin, muistiinpanoihin ja postauksiin, myös poistetut (K8, B6). */
  async listByIds(ids: readonly string[]): Promise<User[]> {
    return this.all().filter((user) => ids.includes(user.id));
  }

  async listActive(): Promise<User[]> {
    return this.all().filter((user) => !user.isDeleted);
  }

  async add(user: User): Promise<Result<void>> {
    return this.store(user);
  }

  async save(user: User): Promise<Result<void>> {
    return this.store(user);
  }

  /** Testin apu: kaikki tallennetut käyttäjät. */
  all(): User[] {
    return [...this.rows.values()].map((row) => User.restore(row));
  }

  /** Uniikki sähköposti kuten tietokannan indeksissä (K1). */
  private store(user: User): Result<void> {
    const taken = this.all().some(
      (other) => other.id !== user.id && other.email.equals(user.email),
    );
    if (taken) return fail(emailTaken());
    this.rows.set(user.id, user.toProps());
    return ok(undefined);
  }
}
