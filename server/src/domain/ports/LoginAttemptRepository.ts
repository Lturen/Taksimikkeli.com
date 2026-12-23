import type { LoginAttempts } from "../auth/LoginAttempts.js";
import type { Email } from "../shared/Email.js";

/** Portti: kirjautumisyritysten tallennus sähköpostin mukaan (J2, A106). */
export interface LoginAttemptRepository {
  /**
   * Hakee laskurin ja varaa sähköpostin transaktion loppuun asti, myös silloin, kun laskuria
   * ei vielä ole (001 O5). Näin samanaikaiset yritykset lasketaan yksitellen (J2).
   */
  findByEmailForUpdate(email: Email): Promise<LoginAttempts | null>;
  save(attempts: LoginAttempts): Promise<void>;
}
