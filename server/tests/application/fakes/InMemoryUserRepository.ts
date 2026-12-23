import type { UserRepository } from "../../../src/domain/ports/UserRepository.js";
import type { Email } from "../../../src/domain/shared/Email.js";
import type { User } from "../../../src/domain/users/User.js";

/** Käyttäjät muistissa. Haku sähköpostilla löytää myös poistetut (K1, A15). */
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();
  private sequence = 0;

  nextId(): string {
    this.sequence += 1;
    return `00000000-0000-4000-8000-${String(this.sequence).padStart(12, "0")}`;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email.equals(email)) return user;
    }
    return null;
  }

  async add(user: User): Promise<void> {
    this.users.set(user.id, user);
  }

  async save(user: User): Promise<void> {
    this.users.set(user.id, user);
  }

  /** Testin apu: kaikki tallennetut käyttäjät. */
  all(): User[] {
    return [...this.users.values()];
  }
}
