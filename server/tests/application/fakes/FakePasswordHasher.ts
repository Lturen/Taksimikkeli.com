import type { PasswordHasher } from "../../../src/domain/ports/PasswordHasher.js";
import type { Password } from "../../../src/domain/users/Password.js";

/**
 * Nopea korvike bcryptille (K4). Tiiviste on tunnistettava, jotta testi näkee,
 * että tallennettu arvo on tiivistäjän tulos eikä frontin SHA-256 sellaisenaan.
 * Muistaa vertailut, jotta testi näkee, että vertailu ajetaan aina (J1, vastausaika).
 */
export class FakePasswordHasher implements PasswordHasher {
  readonly verifiedHashes: (string | null)[] = [];

  async hash(password: Password): Promise<string> {
    return `fake-bcrypt:${password.value}`;
  }

  async verify(password: Password, hash: string | null): Promise<boolean> {
    this.verifiedHashes.push(hash);
    return hash !== null && hash === `fake-bcrypt:${password.value}`;
  }
}
