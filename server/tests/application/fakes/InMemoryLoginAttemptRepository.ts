import type { LoginAttempts } from "../../../src/domain/auth/LoginAttempts.js";
import type { LoginAttemptRepository } from "../../../src/domain/ports/LoginAttemptRepository.js";
import type { Email } from "../../../src/domain/shared/Email.js";

/** Kirjautumisyritykset muistissa sähköpostin mukaan, myös tuntemattomille sähköposteille (001 O5). */
export class InMemoryLoginAttemptRepository implements LoginAttemptRepository {
  private readonly byEmail = new Map<string, LoginAttempts>();

  async findByEmailForUpdate(email: Email): Promise<LoginAttempts | null> {
    return this.byEmail.get(email.value) ?? null;
  }

  async save(attempts: LoginAttempts): Promise<void> {
    this.byEmail.set(attempts.email.value, attempts);
  }
}
