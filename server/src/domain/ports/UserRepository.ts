import type { Email } from "../shared/Email.js";
import type { User } from "../users/User.js";

/** Portti: käyttäjien tallennus. */
export interface UserRepository {
  /** Uuden käyttäjän tunniste (UUID, A108). */
  nextId(): string;
  findById(id: string): Promise<User | null>;
  /** Löytää myös poistetut käyttäjät, koska sähköposti on uniikki kaikkien kesken (K1, A15). */
  findByEmail(email: Email): Promise<User | null>;
  add(user: User): Promise<void>;
  save(user: User): Promise<void>;
}
