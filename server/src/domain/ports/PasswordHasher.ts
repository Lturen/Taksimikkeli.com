import type { Password } from "../users/Password.js";

/** Portti: frontin tiivisteen tiivistys bcryptillä ja vertailu (K4). */
export interface PasswordHasher {
  hash(password: Password): Promise<string>;
  verify(password: Password, hash: string): Promise<boolean>;
}
