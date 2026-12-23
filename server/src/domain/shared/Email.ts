import { fail, ok, type Result } from "./Result.js";
import { ruleViolation } from "./RuleViolation.js";

/** Sähköpostin enimmäispituus (RFC 5321). Muodon raja, ei liiketoiminnan asetus (A105). */
const MAX_LENGTH = 254;

/**
 * Arvo: sähköposti. Toteuttaa säännön K2 (muoto, A105) ja normalisoinnin
 * pienille kirjaimille (K1). Alusta ja lopusta poistetaan välilyönnit (001 O7).
 */
export class Email {
  private constructor(readonly value: string) {}

  /** Luo sähköpostin tai hylkää muodon koodilla `INVALID_EMAIL`. */
  static create(raw: string): Result<Email> {
    const value = raw.trim().toLowerCase();
    return Email.isValid(value) ? ok(new Email(value)) : fail(invalidEmail());
  }

  /** Vertailu arvon perusteella (K1). */
  equals(other: Email): boolean {
    return this.value === other.value;
  }

  private static isValid(value: string): boolean {
    if (value.length === 0 || value.length > MAX_LENGTH) return false;
    if (/\s/.test(value)) return false;

    const parts = value.split("@");
    if (parts.length !== 2) return false;
    const [local, domain] = parts;
    if (!local || !domain) return false;

    return domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".");
  }
}

function invalidEmail() {
  return ruleViolation("INVALID_EMAIL", "Sähköpostin muoto on virheellinen.");
}
