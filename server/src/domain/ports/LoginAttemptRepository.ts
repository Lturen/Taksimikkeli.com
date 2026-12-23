import type { LoginAttempts } from "../auth/LoginAttempts.js";
import type { Email } from "../shared/Email.js";

/** Portti: kirjautumisyritysten tallennus sähköpostin mukaan (J2, A106). */
export interface LoginAttemptRepository {
  findByEmail(email: Email): Promise<LoginAttempts | null>;
  save(attempts: LoginAttempts): Promise<void>;
}
