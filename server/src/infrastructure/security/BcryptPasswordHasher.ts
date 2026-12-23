import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Password } from "../../domain/users/Password.js";

/** Tiivistää frontin SHA-256-tiivisteen bcryptillä (K4, ADR 0003). Työmäärä on asetus BCRYPT_COST. */
export class BcryptPasswordHasher implements PasswordHasher {
  /** Satunnaisen arvon tiiviste samalla työmäärällä; vertailu sitä vastaan ei koskaan onnistu (J1). */
  private readonly dummyHash: string;

  constructor(private readonly cost: number) {
    this.dummyHash = bcrypt.hashSync(randomBytes(32).toString("hex"), cost);
  }

  async hash(password: Password): Promise<string> {
    return bcrypt.hash(password.value, this.cost);
  }

  async verify(password: Password, hash: string | null): Promise<boolean> {
    if (hash === null) {
      await bcrypt.compare(password.value, this.dummyHash);
      return false;
    }
    return bcrypt.compare(password.value, hash);
  }
}
