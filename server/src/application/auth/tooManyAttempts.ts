import type { LoginAttempts } from "../../domain/auth/LoginAttempts.js";
import { ruleViolation, type RuleViolation } from "../../domain/shared/RuleViolation.js";

/** Hylkäys eston aikana (J2): kirjautuminen (001) sekä salasanan ja sähköpostin vaihto (003 H20). */
export function tooManyAttempts(attempts: LoginAttempts, now: Date): RuleViolation {
  return ruleViolation("TOO_MANY_ATTEMPTS", "Liian monta yritystä. Yritä myöhemmin uudelleen.", {
    retryAfterSeconds: attempts.retryAfterSeconds(now),
  });
}
