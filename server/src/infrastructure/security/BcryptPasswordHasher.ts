import bcrypt from "bcrypt";
import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Password } from "../../domain/users/Password.js";

/** Tiivistää frontin SHA-256-tiivisteen bcryptillä (K4, ADR 0003). Työmäärä on asetus BCRYPT_COST. */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number) {}

  async hash(password: Password): Promise<string> {
    return bcrypt.hash(password.value, this.cost);
  }

  async verify(password: Password, hash: string): Promise<boolean> {
    return bcrypt.compare(password.value, hash);
  }
}
