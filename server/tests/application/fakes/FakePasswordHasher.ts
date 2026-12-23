import type { PasswordHasher } from "../../../src/domain/ports/PasswordHasher.js";
import type { Password } from "../../../src/domain/users/Password.js";

/**
 * Nopea korvike bcryptille (K4). Tiiviste on tunnistettava, jotta testi näkee,
 * että tallennettu arvo on tiivistäjän tulos eikä frontin SHA-256 sellaisenaan.
 */
export class FakePasswordHasher implements PasswordHasher {
  async hash(password: Password): Promise<string> {
    return `fake-bcrypt:${password.value}`;
  }

  async verify(password: Password, hash: string): Promise<boolean> {
    return hash === `fake-bcrypt:${password.value}`;
  }
}
